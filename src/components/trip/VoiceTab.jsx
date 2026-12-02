import { useEffect, useState, useCallback, useRef } from "react";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Mic, Play, Pause, Trash2, Radio, Loader2, Square } from "lucide-react";
import { toast } from "sonner";

const fmtDuration = (ms) => {
  const s = Math.max(0, Math.round((ms || 0) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
const fmtAgo = (iso) => {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return new Date(iso).toLocaleString();
};

export default function VoiceTab({ trip, currentUserId }) {
  const tripId = trip?.db_trip_id || trip?.trip_id;
  const isLeader = trip?.leader_id === currentUserId;
  const [clips, setClips] = useState([]);
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const mediaRef = useRef(null);
  const chunksRef = useRef([]);
  const startedAtRef = useRef(0);
  const timerRef = useRef(null);
  const streamRef = useRef(null);

  const refresh = useCallback(async () => {
    try {
      const { data } = await api.get(`/trips/${tripId}/voice`);
      setClips(data || []);
    } catch (e) { toast.error(formatApiError(e?.response?.data?.detail) || e.message); }
  }, [tripId]);

  useEffect(() => { if (tripId) refresh(); }, [tripId, refresh]);

  // Real-time via chat WS (voice broadcasts on chat_manager)
  useEffect(() => {
    const h = () => refresh();
    ["mgt:voice_uploaded", "mgt:voice_deleted"].forEach((ev) => window.addEventListener(ev, h));
    return () => ["mgt:voice_uploaded", "mgt:voice_deleted"].forEach((ev) => window.removeEventListener(ev, h));
  }, [refresh]);

  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia) { toast.error("Mic not supported"); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? "audio/webm;codecs=opus" : "audio/webm";
      const rec = new MediaRecorder(stream, { mimeType: mime });
      mediaRef.current = rec;
      chunksRef.current = [];
      rec.ondataavailable = (e) => e.data.size && chunksRef.current.push(e.data);
      rec.onstop = () => finalize(mime);
      rec.start();
      startedAtRef.current = Date.now();
      setElapsed(0); setRecording(true);
      timerRef.current = setInterval(() => {
        const ms = Date.now() - startedAtRef.current;
        setElapsed(ms);
        if (ms >= 60_000) stopRecording();  // hard cap 60s
      }, 100);
    } catch (e) {
      toast.error("Microphone permission denied");
    }
  };

  const stopRecording = () => {
    try { mediaRef.current?.stop(); } catch {}
    streamRef.current?.getTracks?.().forEach((t) => t.stop());
    if (timerRef.current) clearInterval(timerRef.current);
    setRecording(false);
  };

  const cancelRecording = () => {
    chunksRef.current = [];
    stopRecording();
    setElapsed(0);
  };

  const finalize = async (mime) => {
    if (!chunksRef.current.length) return;
    const dur = Date.now() - startedAtRef.current;
    const blob = new Blob(chunksRef.current, { type: mime });
    if (blob.size === 0) return;
    setUploading(true);
    try {
      const b64 = await new Promise((res) => {
        const r = new FileReader();
        r.onloadend = () => res(String(r.result).split(",", 2)[1]);
        r.readAsDataURL(blob);
      });
    const { data } =  await api.post(`/trips/${tripId}/voice`, {
        audio_b64: b64, mime: "audio/webm", duration_ms: dur,
      });
      toast.success("Voice sent");
      setClips((prev) => [data, ...prev]);
    } catch (e) { toast.error(formatApiError(e?.response?.data?.detail) || e.message); }
    finally { setUploading(false); setElapsed(0); }
  };

  const remove = async (id) => {
    setDeletingId(id);
    try {
      await api.delete(`/trips/${tripId}/voice/${id}`);
      // Remove immediately — don't wait for the WS broadcast round-trip.
      setClips((prev) => prev.filter((c) => c.voice_id !== id));
    } catch (e) {
      toast.error(formatApiError(e?.response?.data?.detail) || e.message);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-3" data-testid="voice-tab">
      <Card className="p-4 bg-card border-border">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${recording ? "bg-[#FF3B30]/15" : "bg-[#002FA7]/10"}`}>
            <Radio className={`w-5 h-5 ${recording ? "text-[#FF3B30]" : "text-[#002FA7]"}`} />
          </div>
          <div className="flex-1">
            <div className="font-display font-bold tracking-tight">Walkie-talkie</div>
            <div className="text-xs text-muted-foreground">
              {recording ? `Recording ${fmtDuration(elapsed)} / 1:00` : `${clips.length} clip${clips.length === 1 ? "" : "s"} · hold to talk`}
            </div>
          </div>
          {!recording ? (
            <Button
              onMouseDown={startRecording} onTouchStart={startRecording}
              onMouseUp={stopRecording} onTouchEnd={stopRecording}
              onMouseLeave={() => recording && stopRecording()}
              disabled={uploading}
              className="bg-[#FF3B30] hover:bg-[#cc2f24] text-white h-12 px-5 select-none"
              data-testid="voice-record-btn"
            >
              {uploading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Mic className="w-4 h-4 mr-2" />}
              {uploading ? "Sending…" : "Push to talk"}
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button onClick={stopRecording} className="bg-[#34C759] hover:bg-[#16a34a] text-white h-12" data-testid="voice-send-btn">
                <Square className="w-4 h-4 mr-2" /> Send
              </Button>
              <Button onClick={cancelRecording} variant="outline" className="h-12">Cancel</Button>
            </div>
          )}
        </div>
        {recording && (
          <div className="mt-3 h-1.5 bg-muted rounded-full overflow-hidden">
            <div className="h-full bg-[#FF3B30] transition-all" style={{ width: `${Math.min(100, (elapsed / 60000) * 100)}%` }} />
          </div>
        )}
      </Card>

      {clips.length === 0 ? (
        <Card className="p-6 text-center text-sm text-muted-foreground bg-card border-border">
          Hold the button, say hi to your convoy.
        </Card>
      ) : clips.map((c) => (
        <ClipRow key={c.voice_id} clip={c} tripId={tripId}
          canDelete={c.user_id === currentUserId || isLeader}
          deleting={deletingId === c.voice_id}
          onDelete={() => remove(c.voice_id)} />
      ))}
    </div>
  );
}

function ClipRow({ clip, tripId, canDelete, deleting, onDelete }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);

  const toggle = () => {
    if (playing) { audioRef.current?.pause(); return; }
    audioRef.current?.play();
  };

  return (
    <Card className="p-3 bg-card border-border" data-testid={`voice-row-${clip.voice_id}`}>
      <div className="flex items-center gap-3">
        <Avatar className="w-9 h-9"><AvatarImage src={clip.picture} /><AvatarFallback>{(clip.user_name || "?").charAt(0)}</AvatarFallback></Avatar>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold truncate">{clip.user_name}</div>
          <div className="text-[11px] text-muted-foreground">{fmtAgo(clip.created_at)}</div>
        </div>
        <Badge className="bg-[#002FA7] text-white text-[11px] font-mono">{fmtDuration(clip.duration_ms)}</Badge>
        <Button size="icon" variant="outline" className="h-9 w-9" onClick={toggle} disabled={deleting} data-testid={`voice-play-${clip.voice_id}`}>
          {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
        </Button>
        {canDelete && (
          <Button size="icon" variant="ghost" className="h-8 w-8" onClick={onDelete} disabled={deleting} data-testid={`voice-delete-${clip.voice_id}`}>
            {deleting ? <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" /> : <Trash2 className="w-3.5 h-3.5 text-[#FF3B30]" />}
          </Button>
        )}
      </div>
      <audio ref={audioRef} src={clip.url}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        className="w-full mt-2 hidden" />
    </Card>
  );
}