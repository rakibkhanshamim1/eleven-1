"use client";

import { useEffect, useRef, useState } from "react";
import { apiGet, errorMessage } from "@/lib/client";
import { Alert, Badge, Card } from "./ui";
import { IconMic, IconChat } from "./icons";

/**
 * Realtime voice session with a conversational agent.
 *
 * The browser never sees the API key: it asks our own /api/agents/<id>/signed-url
 * route for a short-lived WebSocket URL and connects to that.
 *
 * Wire protocol (ElevenLabs Agents WebSocket):
 *   → { user_audio_chunk: "<base64 pcm_16000>" }
 *   ← { type: "audio", audio_event: { audio_base_64, event_id } }
 *   ← { type: "user_transcript" | "agent_response" | "interruption" | "ping" }
 *   → { type: "pong", event_id } in reply to ping
 */

interface Message {
  id: number;
  role: "user" | "agent";
  text: string;
}

type Status = "idle" | "connecting" | "live" | "closed" | "error";

const SAMPLE_RATE = 16000;

export function AgentVoiceChat({ agentId, agentName }: { agentId: string; agentName?: string }) {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [level, setLevel] = useState(0);

  const socketRef = useRef<WebSocket | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const playheadRef = useRef(0);
  const mutedRef = useRef(false);
  const counterRef = useRef(0);

  mutedRef.current = muted;

  useEffect(() => () => teardown(), []);

  function teardown() {
    socketRef.current?.close();
    socketRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    void inputCtxRef.current?.close().catch(() => {});
    inputCtxRef.current = null;
    void outputCtxRef.current?.close().catch(() => {});
    outputCtxRef.current = null;
    playheadRef.current = 0;
    setLevel(0);
  }

  function push(role: Message["role"], text: string) {
    counterRef.current += 1;
    setMessages((prev) => [...prev, { id: counterRef.current, role, text }]);
  }

  async function start() {
    setError(null);
    setMessages([]);
    setStatus("connecting");
    try {
      const { signed_url, token } = await apiGet<{ signed_url?: string; token?: string }>(
        `/agents/${agentId}/signed-url`,
      );
      const url =
        signed_url ??
        (token ? `wss://api.elevenlabs.io/v1/convai/conversation?token=${encodeURIComponent(token)}` : null);
      if (!url) throw new Error("The API did not return a signed URL for this agent.");

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
      });
      streamRef.current = stream;

      const socket = new WebSocket(url);
      socketRef.current = socket;

      socket.onopen = () => {
        setStatus("live");
        socket.send(JSON.stringify({ type: "conversation_initiation_client_data" }));
        startCapture(stream, socket);
      };

      socket.onmessage = (event) => handleMessage(event.data as string);

      socket.onerror = () => {
        setStatus("error");
        setError("The WebSocket connection failed. Check the agent id and that the key has Agents access.");
      };

      socket.onclose = () => {
        setStatus((s) => (s === "error" ? s : "closed"));
        streamRef.current?.getTracks().forEach((t) => t.stop());
      };
    } catch (err) {
      setStatus("error");
      setError(errorMessage(err));
      teardown();
    }
  }

  function startCapture(stream: MediaStream, socket: WebSocket) {
    const ctx = new AudioContext({ sampleRate: SAMPLE_RATE });
    inputCtxRef.current = ctx;
    const source = ctx.createMediaStreamSource(stream);
    // ScriptProcessorNode is deprecated but universally available and exactly
    // what is needed here: fixed-size PCM frames on the audio thread.
    const processor = ctx.createScriptProcessor(4096, 1, 1);

    processor.onaudioprocess = (event) => {
      if (socket.readyState !== WebSocket.OPEN) return;
      const input = event.inputBuffer.getChannelData(0);

      let peak = 0;
      for (let i = 0; i < input.length; i += 1) peak = Math.max(peak, Math.abs(input[i]));
      setLevel(peak);

      if (mutedRef.current) return;

      const pcm = new Int16Array(input.length);
      for (let i = 0; i < input.length; i += 1) {
        const clamped = Math.max(-1, Math.min(1, input[i]));
        pcm[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
      }
      socket.send(JSON.stringify({ user_audio_chunk: toBase64(pcm.buffer) }));
    };

    source.connect(processor);
    processor.connect(ctx.destination);
  }

  function handleMessage(raw: string) {
    let msg: Record<string, unknown>;
    try {
      msg = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return;
    }
    const type = msg.type as string | undefined;

    if (type === "conversation_initiation_metadata") {
      const meta = msg.conversation_initiation_metadata_event as { conversation_id?: string } | undefined;
      if (meta?.conversation_id) setConversationId(meta.conversation_id);
      return;
    }
    if (type === "ping") {
      const ping = msg.ping_event as { event_id?: number } | undefined;
      socketRef.current?.send(JSON.stringify({ type: "pong", event_id: ping?.event_id }));
      return;
    }
    if (type === "user_transcript") {
      const e = msg.user_transcription_event as { user_transcript?: string } | undefined;
      if (e?.user_transcript) push("user", e.user_transcript);
      return;
    }
    if (type === "agent_response") {
      const e = msg.agent_response_event as { agent_response?: string } | undefined;
      if (e?.agent_response) push("agent", e.agent_response);
      return;
    }
    if (type === "agent_response_correction") {
      const e = msg.agent_response_correction_event as { corrected_agent_response?: string } | undefined;
      if (e?.corrected_agent_response) {
        setMessages((prev) => {
          const next = [...prev];
          for (let i = next.length - 1; i >= 0; i -= 1) {
            if (next[i].role === "agent") {
              next[i] = { ...next[i], text: e.corrected_agent_response! };
              break;
            }
          }
          return next;
        });
      }
      return;
    }
    if (type === "audio") {
      const e = msg.audio_event as { audio_base_64?: string } | undefined;
      if (e?.audio_base_64) enqueueAudio(e.audio_base_64);
      return;
    }
    if (type === "interruption") {
      // Drop anything still queued so the agent stops mid-sentence.
      void outputCtxRef.current?.close().catch(() => {});
      outputCtxRef.current = null;
      playheadRef.current = 0;
    }
  }

  function enqueueAudio(base64: string) {
    let ctx = outputCtxRef.current;
    if (!ctx || ctx.state === "closed") {
      ctx = new AudioContext({ sampleRate: SAMPLE_RATE });
      outputCtxRef.current = ctx;
      playheadRef.current = ctx.currentTime;
    }
    const bytes = fromBase64(base64);
    const pcm = new Int16Array(bytes.buffer, bytes.byteOffset, Math.floor(bytes.byteLength / 2));
    const buffer = ctx.createBuffer(1, pcm.length, SAMPLE_RATE);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < pcm.length; i += 1) channel[i] = pcm[i] / 0x8000;

    const node = ctx.createBufferSource();
    node.buffer = buffer;
    node.connect(ctx.destination);
    const startAt = Math.max(ctx.currentTime + 0.02, playheadRef.current);
    node.start(startAt);
    playheadRef.current = startAt + buffer.duration;
  }

  function stop() {
    teardown();
    setStatus("closed");
  }

  const live = status === "live";

  return (
    <Card
      title={`Talk to ${agentName || "this agent"}`}
      description="Browser microphone in, agent voice out. Nothing but a short-lived signed URL reaches the client."
      actions={
        <Badge tone={live ? "good" : status === "error" ? "warn" : "neutral"}>
          {status === "idle" ? "ready" : status}
        </Badge>
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        {!live ? (
          <button type="button" className="nx-btn-primary" onClick={start} disabled={status === "connecting"}>
            <IconMic width={15} height={15} /> {status === "connecting" ? "Connecting…" : "Start conversation"}
          </button>
        ) : (
          <>
            <button type="button" className="nx-btn-danger" onClick={stop}>
              End call
            </button>
            <button type="button" className="nx-btn-ghost" onClick={() => setMuted((m) => !m)}>
              {muted ? "Unmute" : "Mute"}
            </button>
          </>
        )}
        {live ? (
          <div className="flex h-8 items-end gap-0.5">
            {Array.from({ length: 14 }).map((_, i) => (
              <span
                key={i}
                className="w-1 rounded-full bg-accent-500"
                style={{ height: `${Math.max(3, Math.min(1, level * (1 + i / 7)) * 32)}px`, opacity: muted ? 0.25 : 1 }}
              />
            ))}
          </div>
        ) : null}
      </div>

      {conversationId ? (
        <p className="mt-3 font-mono text-[11px] text-fg-faint">conversation {conversationId}</p>
      ) : null}

      {error ? <div className="mt-4"><Alert title="Call failed">{error}</Alert></div> : null}

      <div className="mt-4 max-h-[320px] space-y-2 overflow-y-auto">
        {messages.length === 0 ? (
          <p className="flex items-center gap-2 text-xs text-fg-faint">
            <IconChat width={14} height={14} /> The transcript appears here as you speak.
          </p>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`max-w-[85%] rounded-[12px] px-3 py-2 text-sm ${
                m.role === "user"
                  ? "ml-auto bg-accent-500/15 text-fg"
                  : "bg-sunken text-fg-soft"
              }`}
            >
              <span className="mb-0.5 block text-[10px] uppercase tracking-wide text-fg-faint">
                {m.role === "user" ? "You" : agentName || "Agent"}
              </span>
              {m.text}
            </div>
          ))
        )}
      </div>
    </Card>
  );
}

function toBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function fromBase64(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}
