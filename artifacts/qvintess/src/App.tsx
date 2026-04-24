import { useState, useRef, useEffect, useCallback } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

const FONT = `@import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Syne:wght@400;600;700;800&display=swap');`;

const CATS = ["All", "Career", "Relationships", "Mental Health", "Finance", "General"];
const CC: Record<string, string> = {
  Career: "#4ade80",
  Relationships: "#f472b6",
  "Mental Health": "#a78bfa",
  Finance: "#38bdf8",
  General: "#fb923c",
};

type Comment = {
  id: number;
  user: string;
  user_id: string;
  content: string;
  time: string;
};

type Msg = {
  id: number;
  user: string;
  user_id: string;
  content: string;
  category: string;
  likes: number;
  time: string;
  comments: Comment[];
};

function fmtTime(iso: string): string {
  const d = new Date(iso);
  const diff = Date.now() - d.getTime();
  const s = Math.floor(diff / 1000);
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const days = Math.floor(h / 24);
  if (days < 7) return `${days}d`;
  return d.toLocaleDateString();
}

export default function Qvintess() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [myCode, setMyCode] = useState<string | null>(null);
  const [codeMap, setCodeMap] = useState<Record<string, string>>({});

  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  type Page = "feed" | "detail" | "profile" | "notifications" | "settings";
  const [page, setPage] = useState<Page>("feed");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [activMsg, setActivMsg] = useState<Msg | null>(null);
  const [profUser, setProfUser] = useState<string | null>(null);
  const [prevPage, setPrevPage] = useState<Page>("feed");
  const [cat, setCat] = useState<string>("All");
  const [lang, setLang] = useState<"EN" | "HI">("EN");
  const [newPost, setNewPost] = useState("");
  const [newCat, setNewCat] = useState("General");
  const [newCmt, setNewCmt] = useState("");
  const [liked, setLiked] = useState<Set<number>>(new Set());
  const [showPost, setShowPost] = useState(false);
  const [reportFor, setReportFor] = useState<number | null>(null);
  const [reportBusy, setReportBusy] = useState(false);
  const [reported, setReported] = useState<Set<number>>(new Set());
  const [menuFor, setMenuFor] = useState<number | null>(null);
  type Notif = {
    id: number;
    actor_user_code: string | null;
    post_id: number | null;
    snippet: string | null;
    type: string;
    read: boolean;
    created_at: string;
  };
  const [notifs, setNotifs] = useState<Notif[]>([]);
  const [follows, setFollows] = useState<Set<string>>(new Set());
  const [newFollow, setNewFollow] = useState("");
  const [muted, setMuted] = useState<Set<string>>(() => {
    if (typeof window === "undefined") return new Set();
    try {
      const raw = window.localStorage.getItem("qvintess.muted");
      return new Set(raw ? (JSON.parse(raw) as string[]) : []);
    } catch {
      return new Set();
    }
  });
  const [feedLoading, setFeedLoading] = useState(false);
  const cinRef = useRef<HTMLInputElement | null>(null);

  const t = (en: string, hi: string) => (lang === "HI" ? hi : en);

  // ---------- Auth bootstrap ----------
  useEffect(() => {
    let cancelled = false;

    const cleanUrl = () => {
      if (typeof window === "undefined") return;
      const url = new URL(window.location.href);
      const hadCode = url.searchParams.has("code");
      const hadHashToken = url.hash.includes("access_token");
      if (hadCode) {
        url.searchParams.delete("code");
        url.searchParams.delete("state");
      }
      if (hadCode || hadHashToken) {
        const clean = url.pathname + url.search.replace(/^\?$/, "") + (hadHashToken ? "" : url.hash);
        window.history.replaceState({}, "", clean);
      }
    };

    (async () => {
      // Implicit flow: tokens arrive in the URL hash (#access_token=...).
      // Supabase auto-consumes them when detectSessionInUrl is enabled; we
      // just need to surface any OAuth errors and tidy the URL afterwards.
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        const errDesc = params.get("error_description") || params.get("error");
        if (errDesc) setAuthError(errDesc);
      }

      const { data } = await supabase.auth.getSession();
      if (cancelled) return;
      setSession(data.session);
      setAuthLoading(false);
      cleanUrl();
    })();

    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      setAuthLoading(false);
    });
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  // Load my profile code whenever session changes (and create one if missing).
  const ensureProfile = useCallback(async (userId: string): Promise<string | null> => {
    // 1. Try to read existing profile (created by DB trigger on signup).
    for (let i = 0; i < 3; i++) {
      const { data, error } = await supabase
        .from("profiles")
        .select("code")
        .eq("id", userId)
        .maybeSingle();
      if (error) {
        console.error("[qvintess] profile read failed:", error);
        break;
      }
      if (data?.code) return data.code;
      await new Promise((r) => setTimeout(r, 300));
    }

    // 2. Fallback: trigger never fired (e.g. schema not installed before signup).
    //    Insert a profile ourselves with a deterministic-ish code.
    const fallbackCode = "USER" + userId.replace(/[^a-z0-9]/gi, "").slice(-4).toUpperCase();
    const { data: inserted, error: insertErr } = await supabase
      .from("profiles")
      .insert({ id: userId, code: fallbackCode })
      .select("code")
      .single();
    if (!insertErr && inserted?.code) return inserted.code;

    // 3. If insert raced with the trigger, re-read.
    const { data: again } = await supabase
      .from("profiles")
      .select("code")
      .eq("id", userId)
      .maybeSingle();
    if (again?.code) return again.code;

    if (insertErr) console.error("[qvintess] profile create failed:", insertErr);
    return null;
  }, []);

  useEffect(() => {
    if (!session) {
      setMyCode(null);
      return;
    }
    let cancelled = false;
    (async () => {
      // Banned check: if this account has been flagged, sign out immediately.
      const { data: banRow } = await supabase
        .from("profiles")
        .select("banned")
        .eq("id", session.user.id)
        .maybeSingle();
      if (!cancelled && banRow?.banned) {
        window.alert(
          t(
            "This account has been banned for repeated reports.",
            "बार-बार reports के कारण यह account ban कर दिया गया है।",
          ),
        );
        await supabase.auth.signOut();
        return;
      }
      const code = await ensureProfile(session.user.id);
      if (!cancelled && code) setMyCode(code);
    })();
    return () => {
      cancelled = true;
    };
  }, [session, ensureProfile]);

  const resolveCodes = useCallback(async (ids: string[]) => {
    const missing = Array.from(new Set(ids)).filter((id) => !codeMap[id]);
    if (missing.length === 0) return;
    const { data } = await supabase
      .from("profiles")
      .select("id, code")
      .in("id", missing);
    if (data && data.length) {
      setCodeMap((p) => {
        const n = { ...p };
        for (const r of data as { id: string; code: string }[]) n[r.id] = r.code;
        return n;
      });
    }
  }, [codeMap]);

  const loadFeed = useCallback(async () => {
    if (!session) return;
    setFeedLoading(true);
    const [postsRes, commentsRes, likesRes] = await Promise.all([
      supabase
        .from("posts")
        .select("id, user_id, user_code, content, category, created_at")
        .order("created_at", { ascending: false }),
      supabase
        .from("comments")
        .select("id, post_id, user_code, content, created_at")
        .order("created_at", { ascending: true }),
      supabase.from("likes").select("post_id, user_id"),
    ]);

    if (postsRes.error) console.error("[qvintess] load posts failed:", postsRes.error);
    if (commentsRes.error) console.error("[qvintess] load comments failed:", commentsRes.error);
    if (likesRes.error) console.error("[qvintess] load likes failed:", likesRes.error);

    const commentsByPost = new Map<number, Comment[]>();
    for (const c of (commentsRes.data ?? []) as Array<{
      id: number;
      post_id: number;
      user_code: string | null;
      content: string;
      created_at: string;
    }>) {
      const arr = commentsByPost.get(c.post_id) ?? [];
      arr.push({
        id: c.id,
        user_id: "",
        user: c.user_code ?? "USER??",
        content: c.content,
        time: fmtTime(c.created_at),
      });
      commentsByPost.set(c.post_id, arr);
    }

    const likesByPost = new Map<number, number>();
    const likedByMe = new Set<number>();
    for (const row of (likesRes.data ?? []) as Array<{ post_id: number; user_id: string }>) {
      likesByPost.set(row.post_id, (likesByPost.get(row.post_id) ?? 0) + 1);
      if (row.user_id === session.user.id) likedByMe.add(row.post_id);
    }

    const built: Msg[] = ((postsRes.data ?? []) as Array<{
      id: number;
      user_id: string | null;
      user_code: string | null;
      content: string;
      category: string;
      created_at: string;
    }>).map((p) => ({
      id: p.id,
      user_id: p.user_id ?? "",
      user: p.user_code ?? "USER??",
      content: p.content,
      category: p.category,
      likes: likesByPost.get(p.id) ?? 0,
      time: fmtTime(p.created_at),
      comments: commentsByPost.get(p.id) ?? [],
    }));

    setMsgs(built);
    setLiked(likedByMe);
    setFeedLoading(false);
  }, [session]);

  useEffect(() => {
    if (session) loadFeed();
  }, [session, loadFeed]);

  const loadNotifs = useCallback(async () => {
    if (!session) return;
    const { data, error } = await supabase
      .from("notifications")
      .select("id, actor_user_code, post_id, snippet, type, read, created_at")
      .eq("user_id", session.user.id)
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) {
      console.error("[qvintess] load notifications failed:", error);
      return;
    }
    setNotifs((data ?? []) as Notif[]);
  }, [session]);

  const loadFollows = useCallback(async () => {
    if (!session) return;
    const { data, error } = await supabase
      .from("follows")
      .select("following_code")
      .eq("follower_id", session.user.id);
    if (error) {
      console.error("[qvintess] load follows failed:", error);
      return;
    }
    setFollows(new Set((data ?? []).map((r: { following_code: string }) => r.following_code)));
  }, [session]);

  useEffect(() => {
    if (!session) {
      setNotifs([]);
      setFollows(new Set());
      return;
    }
    loadNotifs();
    loadFollows();
  }, [session, loadNotifs, loadFollows]);

  // ---------- Auth actions ----------
  const signInWithGoogle = async () => {
    setAuthError(null);
    setAuthBusy(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin + window.location.pathname },
    });
    if (error) {
      setAuthError(error.message);
      setAuthBusy(false);
    }
    // On success the browser redirects to Google.
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setMsgs([]);
    setLiked(new Set());
    setActivMsg(null);
    setProfUser(null);
    setPage("feed");
  };

  // ---------- Navigation ----------
  const goDetail = (m: Msg) => {
    setActivMsg(m);
    setPage("detail");
  };
  const goProfile = (code: string, from?: Page) => {
    setProfUser(code);
    setPrevPage(from || "feed");
    setPage("profile");
  };

  // ---------- Mutations ----------
  const toggleLike = async (id: number) => {
    if (!session) return;
    const was = liked.has(id);

    // Optimistic UI: flip the heart and bump count by ±1, clamped at 0.
    setLiked((p) => {
      const n = new Set(p);
      if (was) n.delete(id);
      else n.add(id);
      return n;
    });
    setMsgs((p) =>
      p.map((m) => (m.id === id ? { ...m, likes: Math.max(0, was ? m.likes - 1 : m.likes + 1) } : m)),
    );
    if (activMsg?.id === id)
      setActivMsg((p) => (p ? { ...p, likes: Math.max(0, was ? p.likes - 1 : p.likes + 1) } : p));

    // Persist via the likes join table: one row per (post, user).
    const op = was
      ? supabase.from("likes").delete().eq("post_id", id).eq("user_id", session.user.id)
      : supabase.from("likes").insert({ post_id: id, user_id: session.user.id });
    const { error } = await op;
    // 23505 = duplicate key, e.g. user already liked. Treat as success.
    const benign = error && (error.code === "23505" || /duplicate/i.test(error.message));
    if (error && !benign) {
      console.error("[qvintess] like toggle failed:", error);
      window.alert(t("Could not update like: ", "Like update नहीं हुआ: ") + error.message);
      // Revert optimistic state.
      setLiked((p) => {
        const n = new Set(p);
        if (was) n.add(id);
        else n.delete(id);
        return n;
      });
      setMsgs((p) =>
        p.map((m) => (m.id === id ? { ...m, likes: Math.max(0, was ? m.likes + 1 : m.likes - 1) } : m)),
      );
      if (activMsg?.id === id)
        setActivMsg((p) => (p ? { ...p, likes: Math.max(0, was ? p.likes + 1 : p.likes - 1) } : p));
      return;
    }

    // Reconcile with the authoritative count from the DB.
    const { count } = await supabase
      .from("likes")
      .select("post_id", { count: "exact", head: true })
      .eq("post_id", id);
    const real = Math.max(0, count ?? 0);
    setMsgs((p) => p.map((m) => (m.id === id ? { ...m, likes: real } : m)));
    if (activMsg?.id === id) setActivMsg((p) => (p ? { ...p, likes: real } : p));
  };

  const deletePost = async (id: number) => {
    if (!session) return;
    const post = msgs.find((m) => m.id === id);
    if (!post || post.user_id !== session.user.id) return;
    const ok = window.confirm(
      t("Delete this post? This cannot be undone.", "यह post delete करें? यह undo नहीं हो सकता।"),
    );
    if (!ok) return;
    // Remove dependent comments first (no FK cascade in user's schema).
    const { error: cErr } = await supabase.from("comments").delete().eq("post_id", id);
    if (cErr) {
      console.error("[qvintess] delete comments failed:", cErr);
      window.alert(t("Could not delete: ", "Delete नहीं हुआ: ") + cErr.message);
      return;
    }
    const { error } = await supabase
      .from("posts")
      .delete()
      .eq("id", id)
      .eq("user_id", session.user.id);
    if (error) {
      console.error("[qvintess] delete post failed:", error);
      window.alert(t("Could not delete: ", "Delete नहीं हुआ: ") + error.message);
      return;
    }
    setMsgs((p) => p.filter((m) => m.id !== id));
    setLiked((p) => {
      const n = new Set(p);
      n.delete(id);
      return n;
    });
    if (activMsg?.id === id) {
      setActivMsg(null);
      setPage("feed");
    }
  };

  const REPORT_DELETE_THRESHOLD = 1000;
  const REPORT_BAN_THRESHOLD = 100000;

  const reportPost = async (id: number, reason: "Spam" | "Inappropriate" | "Harassment") => {
    if (!session) return;
    const post = msgs.find((m) => m.id === id);
    if (!post) {
      setReportFor(null);
      return;
    }
    if (post.user_id === session.user.id) {
      window.alert(t("You can't report your own post.", "आप अपनी post report नहीं कर सकते।"));
      setReportFor(null);
      return;
    }
    if (reported.has(id)) {
      window.alert(t("You've already reported this post.", "आप यह post पहले ही report कर चुके हैं।"));
      setReportFor(null);
      return;
    }
    setReportBusy(true);
    // The DB check constraint expects lowercase reason values.
    const { error } = await supabase.from("reports").insert({
      post_id: id,
      reporter_id: session.user.id,
      reason: reason.toLowerCase(),
    });
    if (error) {
      // Unique violation = already reported. Treat as success.
      const dup = error.code === "23505" || /duplicate/i.test(error.message);
      if (!dup) {
        setReportBusy(false);
        setReportFor(null);
        console.error("[qvintess] report failed:", error);
        window.alert(t("Could not report: ", "Report नहीं हुआ: ") + error.message);
        return;
      }
    }
    setReported((p) => {
      const n = new Set(p);
      n.add(id);
      return n;
    });
    setReportFor(null);
    setReportBusy(false);

    // Threshold checks (best-effort; race conditions are acceptable here).
    const { count: postCount } = await supabase
      .from("reports")
      .select("id", { count: "exact", head: true })
      .eq("post_id", id);
    if ((postCount ?? 0) >= REPORT_DELETE_THRESHOLD) {
      await supabase.from("comments").delete().eq("post_id", id);
      await supabase.from("posts").delete().eq("id", id);
      setMsgs((p) => p.filter((m) => m.id !== id));
      if (activMsg?.id === id) {
        setActivMsg(null);
        setPage("feed");
      }
    }

    // Count reports across all posts owned by this user (no owner column on reports).
    const { data: ownerPosts } = await supabase
      .from("posts")
      .select("id")
      .eq("user_id", post.user_id);
    const ownerPostIds = (ownerPosts ?? []).map((p: { id: number }) => p.id);
    let ownerCount = 0;
    if (ownerPostIds.length > 0) {
      const { count } = await supabase
        .from("reports")
        .select("id", { count: "exact", head: true })
        .in("post_id", ownerPostIds);
      ownerCount = count ?? 0;
    }
    if (ownerCount >= REPORT_BAN_THRESHOLD) {
      await supabase.from("profiles").update({ banned: true }).eq("id", post.user_id);
      // Remove all of their posts from the local feed view.
      setMsgs((p) => p.filter((m) => m.user_id !== post.user_id));
    }

    window.alert(t("Thanks. Report submitted.", "धन्यवाद। Report भेज दी गई।"));
  };

  const postMsg = async () => {
    if (!session) return;
    const content = newPost.trim();
    if (!content) return;
    const category = newCat;

    // Make sure the user has a profile (creates one if missing).
    let code = myCode;
    if (!code) {
      code = await ensureProfile(session.user.id);
      if (code) setMyCode(code);
    }
    if (!code) {
      window.alert(t("Could not load your user code. Please sign out and back in.", "User code नहीं मिला। Sign out करके वापस आएं।"));
      return;
    }

    const { data, error } = await supabase
      .from("posts")
      .insert({ user_id: session.user.id, user_code: code, content, category })
      .select("id, user_id, user_code, content, category, created_at")
      .single();

    if (error || !data) {
      console.error("[qvintess] post insert failed:", error);
      window.alert(
        t("Could not save post: ", "Post सेव नहीं हुआ: ") +
          (error?.message ?? "unknown error"),
      );
      return;
    }

    setNewPost("");
    setShowPost(false);
    const m: Msg = {
      id: data.id,
      user_id: data.user_id ?? "",
      user: data.user_code ?? code,
      content: data.content,
      category: data.category,
      likes: 0,
      time: "just now",
      comments: [],
    };
    setMsgs((p) => [m, ...p]);
  };

  const postCmt = async () => {
    if (!session || !activMsg) return;
    const content = newCmt.trim();
    if (!content) return;

    let code = myCode;
    if (!code) {
      code = await ensureProfile(session.user.id);
      if (code) setMyCode(code);
    }
    if (!code) {
      window.alert(t("Could not load your user code. Please sign out and back in.", "User code नहीं मिला। Sign out करके वापस आएं।"));
      return;
    }

    const { data, error } = await supabase
      .from("comments")
      .insert({ post_id: activMsg.id, user_code: code, content })
      .select("id, post_id, user_code, content, created_at")
      .single();

    if (error || !data) {
      console.error("[qvintess] comment insert failed:", error);
      window.alert(
        t("Could not save reply: ", "Reply सेव नहीं हुआ: ") +
          (error?.message ?? "unknown error"),
      );
      return;
    }

    setNewCmt("");
    const c: Comment = {
      id: data.id,
      user_id: "",
      user: data.user_code ?? code,
      content: data.content,
      time: "just now",
    };
    const upd: Msg = { ...activMsg, comments: [...activMsg.comments, c] };
    setActivMsg(upd);

    // Notify post owner (skip when replying to your own post).
    if (activMsg.user_id && activMsg.user_id !== session.user.id) {
      const { error: nErr } = await supabase.from("notifications").insert({
        user_id: activMsg.user_id,
        actor_user_id: session.user.id,
        actor_user_code: code,
        post_id: activMsg.id,
        comment_id: data.id,
        type: "reply",
        snippet: content.slice(0, 140),
      });
      if (nErr) console.error("[qvintess] notification insert failed:", nErr);
    }
    setMsgs((p) => p.map((m) => (m.id === activMsg.id ? upd : m)));
  };

  // ---------- Derived ----------
  const copyPostText = async (id: number) => {
    const m = msgs.find((x) => x.id === id);
    if (!m) return;
    try {
      await navigator.clipboard.writeText(m.content);
      window.alert(t("Copied to clipboard.", "Clipboard पर copy हो गया।"));
    } catch {
      window.alert(t("Copy failed.", "Copy नहीं हुआ।"));
    }
    setMenuFor(null);
  };

  const sharePost = async (id: number) => {
    const m = msgs.find((x) => x.id === id);
    if (!m) return;
    const url = `${window.location.origin}${window.location.pathname}#post-${id}`;
    const text = `${m.user}: ${m.content}`;
    try {
      const nav = navigator as Navigator & { share?: (d: { title?: string; text?: string; url?: string }) => Promise<void> };
      if (nav.share) {
        await nav.share({ title: "Qvintess", text, url });
      } else {
        await navigator.clipboard.writeText(url);
        window.alert(t("Link copied to clipboard.", "Link clipboard पर copy हो गया।"));
      }
    } catch {
      // user cancelled or share failed; do nothing
    }
    setMenuFor(null);
  };

  const markNotifRead = async (id: number) => {
    setNotifs((p) => p.map((n) => (n.id === id ? { ...n, read: true } : n)));
    const { error } = await supabase
      .from("notifications")
      .update({ read: true })
      .eq("id", id);
    if (error) console.error("[qvintess] mark read failed:", error);
  };

  const markAllNotifsRead = async () => {
    if (!session) return;
    const ids = notifs.filter((n) => !n.read).map((n) => n.id);
    if (ids.length === 0) return;
    setNotifs((p) => p.map((n) => ({ ...n, read: true })));
    const { error } = await supabase
      .from("notifications")
      .update({ read: true })
      .in("id", ids);
    if (error) console.error("[qvintess] mark all read failed:", error);
  };

  const openNotification = async (n: Notif) => {
    if (!n.read) await markNotifRead(n.id);
    if (n.post_id) {
      const m = msgs.find((x) => x.id === n.post_id);
      if (m) {
        setActivMsg(m);
        setPrevPage("notifications");
        setPage("detail");
      }
    }
  };

  const addFollow = async (raw: string) => {
    if (!session) return;
    const code = raw.trim().toUpperCase();
    if (!code) return;
    if (!/^USER[0-9A-Z]+$/.test(code)) {
      window.alert(t("Enter a valid code like USER01.", "USER01 जैसा सही code डालें।"));
      return;
    }
    if (code === myCode) {
      window.alert(t("You can't follow yourself.", "आप खुद को follow नहीं कर सकते।"));
      return;
    }
    if (follows.has(code)) {
      setNewFollow("");
      return;
    }
    setFollows((p) => new Set(p).add(code));
    setNewFollow("");
    const { error } = await supabase.from("follows").insert({
      follower_id: session.user.id,
      following_code: code,
    });
    if (error && error.code !== "23505") {
      console.error("[qvintess] follow insert failed:", error);
      window.alert(t("Could not follow: ", "Follow नहीं हुआ: ") + error.message);
      setFollows((p) => {
        const n = new Set(p);
        n.delete(code);
        return n;
      });
    }
  };

  const removeFollow = async (code: string) => {
    if (!session) return;
    setFollows((p) => {
      const n = new Set(p);
      n.delete(code);
      return n;
    });
    const { error } = await supabase
      .from("follows")
      .delete()
      .eq("follower_id", session.user.id)
      .eq("following_code", code);
    if (error) {
      console.error("[qvintess] unfollow failed:", error);
      window.alert(t("Could not unfollow: ", "Unfollow नहीं हुआ: ") + error.message);
      loadFollows();
    }
  };

  const toggleMute = (code: string) => {
    if (!code || code === myCode) return;
    setMuted((p) => {
      const n = new Set(p);
      if (n.has(code)) n.delete(code);
      else n.add(code);
      try {
        window.localStorage.setItem("qvintess.muted", JSON.stringify(Array.from(n)));
      } catch {
        // ignore storage errors
      }
      return n;
    });
  };

  const visibleNotifs = notifs.filter(
    (n) => follows.size === 0 || (n.actor_user_code && follows.has(n.actor_user_code)),
  );
  const unreadCount = visibleNotifs.filter((n) => !n.read).length;

  const visibleMsgs = msgs
    .filter((m) => !muted.has(m.user))
    .map((m) => ({ ...m, comments: m.comments.filter((c) => !muted.has(c.user)) }));
  const filtered = visibleMsgs.filter((m) => cat === "All" || m.category === cat);
  const uMsgs = (code: string) => msgs.filter((m) => m.user === code);
  const uCmts = (code: string) =>
    msgs.flatMap((m) => m.comments.filter((c) => c.user === code).map((c) => ({ ...c, onMsg: m.content })));

  void resolveCodes; // reserved for future profile-by-id lookups

  const Tag = ({ c }: { c: string }) => (
    <span
      style={{
        fontFamily: "monospace",
        fontSize: 9,
        padding: "2px 7px",
        borderRadius: 3,
        fontWeight: 700,
        textTransform: "uppercase",
        background: `${CC[c]}15`,
        color: CC[c],
        border: `1px solid ${CC[c]}28`,
      }}
    >
      {c}
    </span>
  );

  const styles: Record<string, React.CSSProperties> = {
    app: { minHeight: "100vh", maxWidth: 480, margin: "0 auto", background: "#080a0f", color: "#e8eaf0", fontFamily: "'Syne',sans-serif" },
    nav: { position: "sticky", top: 0, zIndex: 50, background: "rgba(8,10,15,0.93)", backdropFilter: "blur(20px)", borderBottom: "1px solid rgba(255,255,255,0.07)", padding: "0 16px", display: "flex", alignItems: "center", height: 56, gap: 10 },
    logo: { fontSize: 18, fontWeight: 800, letterSpacing: -0.5, flex: 1, background: "linear-gradient(135deg,#5b8cff,#00e5c4)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" },
    chip: { fontFamily: "monospace", fontSize: 11, color: "#00e5c4", background: "rgba(0,229,196,0.08)", padding: "4px 8px", borderRadius: 4, cursor: "pointer", border: "1px solid rgba(0,229,196,0.2)" },
    lbtn: { fontFamily: "monospace", fontSize: 11, color: "#5a6070", cursor: "pointer", padding: "4px 8px", borderRadius: 4, border: "1px solid rgba(255,255,255,0.07)", background: "none" },
    back: { background: "none", border: "none", color: "#5a6070", cursor: "pointer", fontSize: 18, padding: "4px 8px" },
    login: { minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "40px 24px", position: "relative", background: "#080a0f" },
    loginLogo: { fontSize: 56, fontWeight: 800, letterSpacing: -2, marginBottom: 32, background: "linear-gradient(135deg,#5b8cff 0%,#00e5c4 60%,#a78bfa 100%)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" },
    input: { width: "100%", maxWidth: 320, background: "#0e1118", border: "1px solid rgba(100,160,255,0.2)", borderRadius: 10, padding: "12px 14px", color: "#e8eaf0", fontFamily: "'Syne',sans-serif", fontSize: 14, outline: "none", marginBottom: 10 },
    primaryBtn: { display: "flex", alignItems: "center", gap: 12, padding: "12px 28px", borderRadius: 10, background: "linear-gradient(135deg,#5b8cff,#00e5c4)", border: "none", cursor: "pointer", fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 14, color: "#08101a", width: "100%", maxWidth: 320, justifyContent: "center" },
    linkBtn: { background: "none", border: "none", color: "#5b8cff", cursor: "pointer", fontFamily: "monospace", fontSize: 12, marginTop: 16 },
    card: { padding: 16, borderBottom: "1px solid rgba(255,255,255,0.07)", cursor: "pointer" },
    row: { display: "flex", alignItems: "center", gap: 8, marginBottom: 10 },
    uc: { fontFamily: "monospace", fontSize: 11, fontWeight: 700, color: "#00e5c4", cursor: "pointer", padding: "2px 6px", borderRadius: 4, background: "rgba(0,229,196,0.06)" },
    mt: { fontFamily: "monospace", fontSize: 10, color: "#5a6070", marginLeft: "auto" },
    mc: { fontSize: 14, lineHeight: 1.65, color: "#c8cad4", marginBottom: 12 },
    acts: { display: "flex", alignItems: "center", gap: 16 },
    act: { display: "flex", alignItems: "center", gap: 5, fontFamily: "monospace", fontSize: 11, color: "#5a6070", cursor: "pointer", padding: "4px 8px", borderRadius: 6, border: "none", background: "none" },
    fab: { position: "fixed", bottom: 24, right: 16, width: 52, height: 52, borderRadius: "50%", background: "linear-gradient(135deg,#5b8cff,#00e5c4)", border: "none", cursor: "pointer", fontSize: 24, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", zIndex: 40 },
    ov: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.72)", zIndex: 60, display: "flex", alignItems: "flex-end" },
    sh: { background: "#0e1118", borderRadius: "20px 20px 0 0", padding: 20, width: "100%", borderTop: "1px solid rgba(100,160,255,0.2)" },
    ta: { width: "100%", background: "#141820", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 10, padding: "12px 14px", color: "#e8eaf0", fontFamily: "'Syne',sans-serif", fontSize: 14, resize: "none", minHeight: 100, outline: "none" },
    cs: { background: "#141820", border: "1px solid rgba(255,255,255,0.07)", color: "#e8eaf0", borderRadius: 8, padding: "6px 10px", fontFamily: "monospace", fontSize: 11, outline: "none", cursor: "pointer", flex: 1 },
    pb: { padding: "8px 20px", borderRadius: 8, background: "#5b8cff", border: "none", color: "#fff", fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 13, cursor: "pointer" },
    cbar: { position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)", width: "100%", maxWidth: 480, background: "#0e1118", borderTop: "1px solid rgba(255,255,255,0.07)", padding: "10px 14px", display: "flex", gap: 10, alignItems: "center", zIndex: 40 },
    cin: { flex: 1, background: "#141820", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 8, padding: "8px 12px", color: "#e8eaf0", fontFamily: "'Syne',sans-serif", fontSize: 13, outline: "none" },
    sb: { padding: "8px 14px", background: "#5b8cff", border: "none", borderRadius: 8, color: "#fff", fontSize: 16, cursor: "pointer" },
    ph: { padding: "28px 16px 20px", borderBottom: "1px solid rgba(255,255,255,0.07)", textAlign: "center" },
    av: { width: 72, height: 72, borderRadius: "50%", background: "linear-gradient(135deg,#5b8cff,#00e5c4)", margin: "0 auto 12px", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "monospace", fontSize: 11, fontWeight: 700, color: "#fff" },
  };

  // ---------- Render: loading ----------
  if (authLoading) {
    return (
      <>
        <style>{`${FONT} *{box-sizing:border-box;margin:0;padding:0} body{background:#080a0f}`}</style>
        <div style={styles.app}>
          <div style={styles.login}>
            <div style={styles.loginLogo}>Qvintess</div>
          </div>
        </div>
      </>
    );
  }

  // ---------- Render: auth ----------
  if (!session) {
    const gbtn: React.CSSProperties = {
      display: "flex",
      alignItems: "center",
      gap: 12,
      padding: "14px 28px",
      borderRadius: 12,
      background: "#0e1118",
      border: "1px solid rgba(100,160,255,0.2)",
      cursor: authBusy ? "wait" : "pointer",
      fontFamily: "'Syne',sans-serif",
      fontWeight: 600,
      fontSize: 14,
      color: "#e8eaf0",
      width: "100%",
      maxWidth: 300,
      justifyContent: "center",
      opacity: authBusy ? 0.7 : 1,
    };
    return (
      <>
        <style>{`${FONT} *{box-sizing:border-box;margin:0;padding:0} body{background:#080a0f}`}</style>
        <div style={styles.app}>
          <div style={styles.login}>
            <div style={styles.loginLogo}>Qvintess</div>
            <button style={gbtn} onClick={signInWithGoogle} disabled={authBusy}>
              <svg width="18" height="18" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              {authBusy
                ? t("Redirecting…", "रीडायरेक्ट हो रहा है…")
                : t("Continue with Google", "Google से जारी रखें")}
            </button>
            {authError && (
              <div style={{ color: "#ff5b7a", fontSize: 12, marginTop: 16, maxWidth: 320, textAlign: "center" }}>
                {authError}
              </div>
            )}
            <button
              style={{ background: "none", border: "none", color: "#5a6070", cursor: "pointer", fontFamily: "monospace", fontSize: 12, marginTop: 24 }}
              onClick={() => setLang((l) => (l === "EN" ? "HI" : "EN"))}
            >
              {lang === "EN" ? "हिंदी" : "English"}
            </button>
          </div>
        </div>
      </>
    );
  }

  // ---------- Render: app ----------
  const PostMenu = ({ post }: { post: Msg }) => {
    const isOwner = session?.user.id === post.user_id;
    const item = (
      label: string,
      icon: string,
      onClick: () => void,
      danger?: boolean,
    ) => (
      <button
        onClick={(e) => { e.stopPropagation(); onClick(); }}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          width: "100%",
          padding: "11px 14px",
          background: "none",
          border: "none",
          color: danger ? "#ff5b7a" : "#e8eaf0",
          fontSize: 14,
          textAlign: "left",
          cursor: "pointer",
        }}
        onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.05)")}
        onMouseLeave={(e) => (e.currentTarget.style.background = "none")}
      >
        <span style={{ fontSize: 15, width: 18, textAlign: "center" }}>{icon}</span>
        <span>{label}</span>
      </button>
    );
    return (
      <>
        <div
          style={{ position: "fixed", inset: 0, zIndex: 40 }}
          onClick={(e) => { e.stopPropagation(); setMenuFor(null); }}
        />
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            position: "absolute",
            top: "calc(100% + 6px)",
            right: 0,
            minWidth: 200,
            background: "#12151c",
            border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: 10,
            boxShadow: "0 10px 30px rgba(0,0,0,0.5)",
            padding: "6px 0",
            zIndex: 50,
            overflow: "hidden",
          }}
        >
          {item(t("Copy text", "Text copy करें"), "📋", () => copyPostText(post.id))}
          {item(t("Share link", "Link share करें"), "🔗", () => sharePost(post.id))}
          {!isOwner && item(t("Report post", "Post report करें"), "⚑", () => { setMenuFor(null); setReportFor(post.id); })}
          {isOwner && item(t("Delete post", "Post delete करें"), "🗑", () => { setMenuFor(null); deletePost(post.id); }, true)}
        </div>
      </>
    );
  };

  return (
    <>
      <style>{`${FONT} *{box-sizing:border-box;margin:0;padding:0} body{background:#080a0f}`}</style>
      <div style={styles.app}>

        {page === "feed" && (
          <>
            <nav style={styles.nav}>
              <span style={styles.logo}>Qvintess</span>
              <button
                style={{ ...styles.lbtn, position: "relative", padding: "6px 10px" }}
                onClick={() => { setPrevPage("feed"); setPage("notifications"); }}
                title={t("Notifications", "Notifications")}
                aria-label={t("Notifications", "Notifications")}
              >
                🔔
                {unreadCount > 0 && (
                  <span
                    style={{
                      position: "absolute",
                      top: -4,
                      right: -4,
                      minWidth: 16,
                      height: 16,
                      padding: "0 4px",
                      borderRadius: 10,
                      background: "#ff3b5b",
                      color: "#fff",
                      fontSize: 10,
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      lineHeight: 1,
                    }}
                  >
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>
              <button
                style={styles.lbtn}
                onClick={() => { setPrevPage("feed"); setPage("settings"); }}
                title={t("Settings", "Settings")}
                aria-label={t("Settings", "Settings")}
              >
                ⚙
              </button>
              <button style={styles.lbtn} onClick={() => setLang((l) => (l === "EN" ? "HI" : "EN"))}>{lang}</button>
              <button style={styles.lbtn} onClick={signOut}>{t("Out", "बाहर")}</button>
              <span style={styles.chip} onClick={() => myCode && goProfile(myCode, "feed")}>{myCode ?? "…"}</span>
            </nav>
            <div style={{ paddingBottom: 80 }}>
              <div style={{ display: "flex", gap: 8, padding: "12px 16px", overflowX: "auto", borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
                {CATS.map((c) => (
                  <button
                    key={c}
                    onClick={() => setCat(c)}
                    style={{
                      fontFamily: "monospace",
                      fontSize: 11,
                      padding: "5px 12px",
                      borderRadius: 20,
                      border: `1px solid ${cat === c ? "#5b8cff" : "rgba(255,255,255,0.07)"}`,
                      color: cat === c ? "#fff" : "#5a6070",
                      background: cat === c ? "#5b8cff" : "none",
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {c}
                  </button>
                ))}
              </div>
              {feedLoading && msgs.length === 0 ? (
                <p style={{ padding: 48, textAlign: "center", fontFamily: "monospace", fontSize: 12, color: "#5a6070" }}>
                  {t("Loading…", "लोड हो रहा है…")}
                </p>
              ) : filtered.length === 0 ? (
                <p style={{ padding: 48, textAlign: "center", fontFamily: "monospace", fontSize: 12, color: "#5a6070" }}>
                  {t("No posts yet. Be the first!", "अभी कोई post नहीं।")}
                </p>
              ) : (
                filtered.map((m) => (
                  <div style={styles.card} key={m.id}>
                    <div style={styles.row}>
                      <span style={styles.uc} onClick={(e) => { e.stopPropagation(); goProfile(m.user, "feed"); }}>{m.user}</span>
                      <Tag c={m.category} />
                      <span style={styles.mt}>{m.time}</span>
                    </div>
                    <div style={styles.mc} onClick={() => goDetail(m)}>{m.content}</div>
                    <div style={styles.acts}>
                      <button style={{ ...styles.act, color: liked.has(m.id) ? "#ff5b7a" : "#5a6070" }} onClick={() => toggleLike(m.id)}>
                        {liked.has(m.id) ? "♥" : "♡"} {m.likes}
                      </button>
                      <span style={styles.act} onClick={() => goDetail(m)}>💬 {m.comments.length} {t("replies", "जवाब")}</span>
                      <div style={{ marginLeft: "auto", position: "relative" }}>
                        <button
                          style={{ ...styles.act, color: "#5a6070", background: "none", border: "none", cursor: "pointer", padding: "4px 8px", fontSize: 18, lineHeight: 1 }}
                          onClick={(e) => { e.stopPropagation(); setMenuFor(menuFor === m.id ? null : m.id); }}
                          title={t("More", "और")}
                          aria-label={t("More", "और")}
                        >
                          ⋮
                        </button>
                        {menuFor === m.id && <PostMenu post={m} />}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
            <button style={styles.fab} onClick={() => setShowPost(true)}>＋</button>
            {showPost && (
              <div style={styles.ov} onClick={() => setShowPost(false)}>
                <div style={styles.sh} onClick={(e) => e.stopPropagation()}>
                  <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 16, display: "flex", justifyContent: "space-between" }}>
                    <span>{t("Share anonymously", "अनाम share करें")}</span>
                    <button style={{ background: "none", border: "none", color: "#5a6070", fontSize: 20, cursor: "pointer" }} onClick={() => setShowPost(false)}>✕</button>
                  </div>
                  <textarea style={styles.ta} value={newPost} onChange={(e) => setNewPost(e.target.value)} placeholder={t("What's on your mind?", "क्या चल रहा है?")} />
                  <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
                    <select style={styles.cs} value={newCat} onChange={(e) => setNewCat(e.target.value)}>
                      {CATS.filter((c) => c !== "All").map((c) => <option key={c}>{c}</option>)}
                    </select>
                    <button style={styles.pb} onClick={postMsg}>{t("Post", "Post करें")}</button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {reportFor !== null && (
          <div style={styles.ov} onClick={() => !reportBusy && setReportFor(null)}>
            <div style={styles.sh} onClick={(e) => e.stopPropagation()}>
              <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 16, display: "flex", justifyContent: "space-between" }}>
                <span>{t("Report this post", "इस post को report करें")}</span>
                <button
                  style={{ background: "none", border: "none", color: "#5a6070", fontSize: 20, cursor: "pointer" }}
                  onClick={() => !reportBusy && setReportFor(null)}
                >
                  ✕
                </button>
              </div>
              <div style={{ fontFamily: "monospace", fontSize: 11, color: "#5a6070", marginBottom: 12 }}>
                {t("Choose a reason:", "कारण चुनें:")}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {(["Spam", "Inappropriate", "Harassment"] as const).map((r) => (
                  <button
                    key={r}
                    disabled={reportBusy}
                    style={{
                      padding: "12px 14px",
                      borderRadius: 10,
                      border: "1px solid rgba(255,255,255,0.07)",
                      background: "rgba(255,255,255,0.03)",
                      color: "#e8eaf0",
                      fontSize: 14,
                      textAlign: "left",
                      cursor: reportBusy ? "default" : "pointer",
                      opacity: reportBusy ? 0.5 : 1,
                    }}
                    onClick={() => reportPost(reportFor, r)}
                  >
                    {r === "Spam" && t("Spam", "Spam")}
                    {r === "Inappropriate" && t("Inappropriate", "अनुचित")}
                    {r === "Harassment" && t("Harassment", "उत्पीड़न")}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {page === "detail" && activMsg && (
          <>
            <nav style={styles.nav}>
              <button style={styles.back} onClick={() => setPage("feed")}>←</button>
              <span style={{ ...styles.logo, fontSize: 15 }}>Thread</span>
              <button style={styles.lbtn} onClick={() => setLang((l) => (l === "EN" ? "HI" : "EN"))}>{lang}</button>
            </nav>
            <div style={{ paddingBottom: 80 }}>
              <div style={{ ...styles.card, cursor: "default" }}>
                <div style={styles.row}>
                  <span style={styles.uc} onClick={() => goProfile(activMsg.user, "detail")}>{activMsg.user}</span>
                  <Tag c={activMsg.category} />
                  <span style={styles.mt}>{activMsg.time}</span>
                </div>
                <div style={{ fontSize: 16, lineHeight: 1.7, color: "#e8eaf0", margin: "12px 0 16px" }}>{activMsg.content}</div>
                <div style={styles.acts}>
                  <button style={{ ...styles.act, color: liked.has(activMsg.id) ? "#ff5b7a" : "#5a6070" }} onClick={() => toggleLike(activMsg.id)}>
                    {liked.has(activMsg.id) ? "♥" : "♡"} {activMsg.likes}
                  </button>
                  <span style={styles.act}>💬 {activMsg.comments.length} {t("replies", "जवाब")}</span>
                  <div style={{ marginLeft: "auto", position: "relative" }}>
                    <button
                      style={{ ...styles.act, color: "#5a6070", background: "none", border: "none", cursor: "pointer", padding: "4px 8px", fontSize: 18, lineHeight: 1 }}
                      onClick={(e) => { e.stopPropagation(); setMenuFor(menuFor === activMsg.id ? null : activMsg.id); }}
                      title={t("More", "और")}
                      aria-label={t("More", "और")}
                    >
                      ⋮
                    </button>
                    {menuFor === activMsg.id && <PostMenu post={activMsg} />}
                  </div>
                </div>
              </div>
              <div style={{ padding: "12px 16px", fontFamily: "monospace", fontSize: 11, color: "#5a6070", textTransform: "uppercase", letterSpacing: 1.5, borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
                {t("Replies", "जवाब")} · {activMsg.comments.length}
              </div>
              {activMsg.comments.length === 0 ? (
                <div style={{ padding: 32, textAlign: "center", fontFamily: "monospace", fontSize: 12, color: "#5a6070" }}>{t("No replies yet.", "अभी कोई जवाब नहीं।")}</div>
              ) : (
                activMsg.comments.map((c) => (
                  <div style={{ padding: "14px 16px", borderBottom: "1px solid rgba(255,255,255,0.07)" }} key={c.id}>
                    <div style={styles.row}>
                      <span style={styles.uc} onClick={() => goProfile(c.user, "detail")}>{c.user}</span>
                      <span style={styles.mt}>{c.time}</span>
                    </div>
                    <div style={{ fontSize: 13, lineHeight: 1.6, color: "#b0b4c0" }}>{c.content}</div>
                  </div>
                ))
              )}
            </div>
            <div style={styles.cbar}>
              <input
                style={styles.cin}
                ref={cinRef}
                value={newCmt}
                onChange={(e) => setNewCmt(e.target.value)}
                placeholder={t("Write a reply…", "जवाब लिखें…")}
                onKeyDown={(e) => e.key === "Enter" && postCmt()}
              />
              <button style={styles.sb} onClick={postCmt}>↑</button>
            </div>
          </>
        )}

        {page === "profile" && profUser && (() => {
          const pm = uMsgs(profUser);
          const pc = uCmts(profUser);
          return (
            <>
              <nav style={styles.nav}>
                <button style={styles.back} onClick={() => setPage(prevPage)}>←</button>
                <span style={{ ...styles.logo, fontSize: 15 }}>Profile</span>
                <button style={styles.lbtn} onClick={() => setLang((l) => (l === "EN" ? "HI" : "EN"))}>{lang}</button>
              </nav>
              <div style={{ paddingBottom: 40 }}>
                <div style={styles.ph}>
                  <div style={styles.av}>{profUser}</div>
                  <div style={{ fontFamily: "monospace", fontSize: 22, fontWeight: 700, marginBottom: 4 }}>{profUser}</div>
                  {profUser === myCode && (
                    <div style={{ fontFamily: "monospace", fontSize: 10, color: "#00e5c4", background: "rgba(0,229,196,0.08)", padding: "3px 10px", borderRadius: 20, display: "inline-block", marginBottom: 12 }}>
                      ● {t("You", "आप")}
                    </div>
                  )}
                  {profUser !== myCode && (
                    <div style={{ marginBottom: 12 }}>
                      <button
                        onClick={() => toggleMute(profUser)}
                        style={{
                          fontFamily: "monospace",
                          fontSize: 11,
                          padding: "6px 14px",
                          borderRadius: 20,
                          border: `1px solid ${muted.has(profUser) ? "#ff5b7a" : "rgba(255,255,255,0.15)"}`,
                          color: muted.has(profUser) ? "#ff5b7a" : "#b0b4c0",
                          background: "none",
                          cursor: "pointer",
                        }}
                      >
                        {muted.has(profUser)
                          ? "🔇 " + t("Unmute", "Unmute करें")
                          : "🔕 " + t("Mute", "Mute करें")}
                      </button>
                    </div>
                  )}
                  <div style={{ display: "flex", gap: 24, justifyContent: "center" }}>
                    <div>
                      <div style={{ fontFamily: "monospace", fontSize: 20, fontWeight: 700, color: "#5b8cff" }}>{pm.length}</div>
                      <div style={{ fontSize: 11, color: "#5a6070" }}>Posts</div>
                    </div>
                    <div>
                      <div style={{ fontFamily: "monospace", fontSize: 20, fontWeight: 700, color: "#5b8cff" }}>{pc.length}</div>
                      <div style={{ fontSize: 11, color: "#5a6070" }}>Replies</div>
                    </div>
                  </div>
                </div>
                <div style={{ padding: "12px 16px", fontFamily: "monospace", fontSize: 10, textTransform: "uppercase", letterSpacing: 2, color: "#5a6070", borderBottom: "1px solid rgba(255,255,255,0.07)" }}>📝 Posts</div>
                {pm.length === 0 ? (
                  <p style={{ padding: 32, textAlign: "center", fontFamily: "monospace", fontSize: 12, color: "#5a6070" }}>{t("No posts yet.", "अभी कोई post नहीं।")}</p>
                ) : (
                  pm.map((m) => (
                    <div style={styles.card} key={m.id} onClick={() => { setActivMsg(m); setPrevPage("profile"); setPage("detail"); }}>
                      <div style={styles.row}><Tag c={m.category} /><span style={styles.mt}>{m.time}</span></div>
                      <div style={styles.mc}>{m.content}</div>
                    </div>
                  ))
                )}
                <div style={{ padding: "12px 16px", fontFamily: "monospace", fontSize: 10, textTransform: "uppercase", letterSpacing: 2, color: "#5a6070", borderBottom: "1px solid rgba(255,255,255,0.07)", marginTop: 8 }}>💬 Replies</div>
                {pc.length === 0 ? (
                  <p style={{ padding: 32, textAlign: "center", fontFamily: "monospace", fontSize: 12, color: "#5a6070" }}>{t("No replies yet.", "अभी कोई reply नहीं।")}</p>
                ) : (
                  pc.map((c, i) => (
                    <div style={{ padding: "14px 16px", borderBottom: "1px solid rgba(255,255,255,0.07)" }} key={i}>
                      <div style={{ fontSize: 13, color: "#b0b4c0" }}>{c.content}</div>
                      <div style={{ fontSize: 11, color: "#5a6070", marginTop: 4 }}>↳ {c.onMsg}</div>
                    </div>
                  ))
                )}
              </div>
            </>
          );
        })()}

        {page === "notifications" && (
          <>
            <nav style={styles.nav}>
              <button style={styles.back} onClick={() => setPage(prevPage)}>←</button>
              <span style={{ ...styles.logo, fontSize: 15 }}>{t("Notifications", "Notifications")}</span>
              <button
                style={{ ...styles.lbtn, opacity: unreadCount > 0 ? 1 : 0.4 }}
                onClick={markAllNotifsRead}
                disabled={unreadCount === 0}
              >
                {t("Read all", "सब read")}
              </button>
            </nav>
            <div style={{ paddingBottom: 40 }}>
              {follows.size > 0 && (
                <div style={{ padding: "10px 16px", fontFamily: "monospace", fontSize: 11, color: "#00e5c4", borderBottom: "1px solid rgba(255,255,255,0.07)", background: "rgba(0,229,196,0.05)" }}>
                  ⚙ {t("Filtered to ", "Filter: ")}{follows.size}{t(" followed user(s)", " follow किए users")}
                </div>
              )}
              {visibleNotifs.length === 0 ? (
                <p style={{ padding: 48, textAlign: "center", fontFamily: "monospace", fontSize: 12, color: "#5a6070" }}>
                  {follows.size > 0
                    ? t("No notifications from followed users.", "Follow किए users से कोई notification नहीं।")
                    : t("No notifications yet.", "अभी कोई notification नहीं।")}
                </p>
              ) : (
                visibleNotifs.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => openNotification(n)}
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 12,
                      padding: "14px 16px",
                      borderBottom: "1px solid rgba(255,255,255,0.07)",
                      background: n.read ? "transparent" : "rgba(91,140,255,0.06)",
                      cursor: "pointer",
                      position: "relative",
                    }}
                  >
                    {!n.read && (
                      <span
                        style={{
                          position: "absolute",
                          left: 6,
                          top: "50%",
                          transform: "translateY(-50%)",
                          width: 6,
                          height: 6,
                          borderRadius: "50%",
                          background: "#5b8cff",
                        }}
                      />
                    )}
                    <span style={{ fontSize: 18 }}>💬</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, color: "#e8eaf0", lineHeight: 1.5 }}>
                        <span style={{ ...styles.uc, fontSize: 12 }}>{n.actor_user_code ?? "USER??"}</span>
                        <span style={{ color: "#b0b4c0" }}>
                          {" "}
                          {t("replied to your post", "ने आपकी post पर reply किया")}
                        </span>
                      </div>
                      {n.snippet && (
                        <div style={{ fontSize: 12, color: "#5a6070", marginTop: 4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          "{n.snippet}"
                        </div>
                      )}
                      <div style={{ fontSize: 10, color: "#5a6070", fontFamily: "monospace", marginTop: 4 }}>
                        {fmtTime(n.created_at)}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}

        {page === "settings" && (
          <>
            <nav style={styles.nav}>
              <button style={styles.back} onClick={() => setPage(prevPage)}>←</button>
              <span style={{ ...styles.logo, fontSize: 15 }}>{t("Settings", "Settings")}</span>
              <button style={styles.lbtn} onClick={() => setLang((l) => (l === "EN" ? "HI" : "EN"))}>{lang}</button>
            </nav>
            <div style={{ paddingBottom: 40 }}>
              <div style={{ padding: "16px 16px 8px", fontFamily: "monospace", fontSize: 10, textTransform: "uppercase", letterSpacing: 2, color: "#5a6070" }}>
                🔔 {t("Notification filter", "Notification filter")}
              </div>
              <div style={{ padding: "0 16px 12px", fontSize: 12, color: "#b0b4c0", lineHeight: 1.6 }}>
                {follows.size === 0
                  ? t(
                      "You'll get notifications from everyone. Follow specific users below to receive notifications only from them.",
                      "अभी सब users से notifications आएंगी। नीचे specific users follow करके सिर्फ उनकी notifications पाएं।",
                    )
                  : t(
                      "You'll only get notifications from the users below. Remove all to receive notifications from everyone.",
                      "सिर्फ नीचे दिए users की notifications आएंगी। सब हटा दें तो सबकी आएंगी।",
                    )}
              </div>
              <div style={{ padding: "0 16px 16px", display: "flex", gap: 8 }}>
                <input
                  value={newFollow}
                  onChange={(e) => setNewFollow(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addFollow(newFollow)}
                  placeholder="USER01"
                  style={{
                    flex: 1,
                    padding: "10px 12px",
                    background: "rgba(255,255,255,0.04)",
                    border: "1px solid rgba(255,255,255,0.08)",
                    borderRadius: 8,
                    color: "#e8eaf0",
                    fontFamily: "monospace",
                    fontSize: 13,
                  }}
                />
                <button
                  onClick={() => addFollow(newFollow)}
                  style={{
                    padding: "10px 16px",
                    borderRadius: 8,
                    border: "none",
                    background: "#5b8cff",
                    color: "#fff",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {t("Follow", "Follow")}
                </button>
              </div>
              <div style={{ padding: "0 16px", fontFamily: "monospace", fontSize: 10, textTransform: "uppercase", letterSpacing: 2, color: "#5a6070", marginBottom: 8 }}>
                {t("Following", "Follow किए")} · {follows.size}
              </div>
              {follows.size === 0 ? (
                <p style={{ padding: "12px 16px 32px", fontSize: 12, color: "#5a6070", fontFamily: "monospace" }}>
                  {t("Not following anyone — receiving from all users.", "किसी को follow नहीं — सब से notifications आ रही हैं।")}
                </p>
              ) : (
                Array.from(follows).sort().map((code) => (
                  <div
                    key={code}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "12px 16px",
                      borderBottom: "1px solid rgba(255,255,255,0.07)",
                    }}
                  >
                    <span style={{ ...styles.uc, fontSize: 13 }}>{code}</span>
                    <button
                      onClick={() => removeFollow(code)}
                      style={{
                        padding: "6px 12px",
                        borderRadius: 6,
                        border: "1px solid rgba(255,91,122,0.3)",
                        background: "none",
                        color: "#ff5b7a",
                        fontSize: 11,
                        cursor: "pointer",
                      }}
                    >
                      {t("Unfollow", "Unfollow")}
                    </button>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </>
  );
}
