import { useState, useRef } from "react";

const FONT = `@import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Syne:wght@400;600;700;800&display=swap');`;

type UserCode = string;
type Comment = { id: number; user: UserCode; content: string; time: string };
type Msg = {
  id: number;
  user: UserCode;
  content: string;
  category: string;
  likes: number;
  time: string;
  comments: Comment[];
};

const registry: Record<string, { code: string; joined: string }> = {};
let nextIdx = 1;
function assignCode() {
  const code = `USER${String(nextIdx).padStart(2, "0")}`;
  nextIdx++;
  registry[code] = { code, joined: "Apr 2026" };
  return code;
}

const CATS = ["All", "Career", "Relationships", "Mental Health", "Finance", "General"];
const CC: Record<string, string> = {
  Career: "#4ade80",
  Relationships: "#f472b6",
  "Mental Health": "#a78bfa",
  Finance: "#38bdf8",
  General: "#fb923c",
};

export default function Qvintess() {
  const [page, setPage] = useState<string>("login");
  const [me, setMe] = useState<UserCode | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [activMsg, setActivMsg] = useState<Msg | null>(null);
  const [profUser, setProfUser] = useState<UserCode | null>(null);
  const [prevPage, setPrevPage] = useState<string>("feed");
  const [cat, setCat] = useState<string>("All");
  const [lang, setLang] = useState<"EN" | "HI">("EN");
  const [newPost, setNewPost] = useState("");
  const [newCat, setNewCat] = useState("General");
  const [newCmt, setNewCmt] = useState("");
  const [liked, setLiked] = useState<Set<number>>(new Set());
  const [showPost, setShowPost] = useState(false);
  const cinRef = useRef<HTMLInputElement | null>(null);

  const t = (en: string, hi: string) => (lang === "HI" ? hi : en);
  const login = () => {
    const c = assignCode();
    setMe(c);
    setPage("feed");
  };
  const goDetail = (m: Msg) => {
    setActivMsg(m);
    setPage("detail");
  };
  const goProfile = (code: UserCode, from?: string) => {
    setProfUser(code);
    setPrevPage(from || "feed");
    setPage("profile");
  };

  const toggleLike = (id: number) => {
    const was = liked.has(id);
    setLiked((p) => {
      const n = new Set(p);
      if (was) n.delete(id);
      else n.add(id);
      return n;
    });
    setMsgs((p) => p.map((m) => (m.id === id ? { ...m, likes: was ? m.likes - 1 : m.likes + 1 } : m)));
    if (activMsg?.id === id)
      setActivMsg((p) => (p ? { ...p, likes: was ? p.likes - 1 : p.likes + 1 } : p));
  };

  const postMsg = () => {
    if (!newPost.trim() || !me) return;
    const m: Msg = {
      id: msgs.length + 1,
      user: me,
      content: newPost.trim(),
      category: newCat,
      likes: 0,
      time: "just now",
      comments: [],
    };
    setMsgs((p) => [m, ...p]);
    setNewPost("");
    setShowPost(false);
  };

  const postCmt = () => {
    if (!newCmt.trim() || !activMsg || !me) return;
    const c: Comment = {
      id: activMsg.comments.length + 1,
      user: me,
      content: newCmt.trim(),
      time: "just now",
    };
    const upd: Msg = { ...activMsg, comments: [...activMsg.comments, c] };
    setActivMsg(upd);
    setMsgs((p) => p.map((m) => (m.id === activMsg.id ? upd : m)));
    setNewCmt("");
  };

  const filtered = msgs.filter((m) => cat === "All" || m.category === cat);
  const uMsgs = (code: UserCode) => msgs.filter((m) => m.user === code);
  const uCmts = (code: UserCode) =>
    msgs.flatMap((m) => m.comments.filter((c) => c.user === code).map((c) => ({ ...c, onMsg: m.content })));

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
    loginLogo: { fontSize: 56, fontWeight: 800, letterSpacing: -2, marginBottom: 40, background: "linear-gradient(135deg,#5b8cff 0%,#00e5c4 60%,#a78bfa 100%)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" },
    gbtn: { display: "flex", alignItems: "center", gap: 12, padding: "14px 28px", borderRadius: 12, background: "#0e1118", border: "1px solid rgba(100,160,255,0.2)", cursor: "pointer", fontFamily: "'Syne',sans-serif", fontWeight: 600, fontSize: 14, color: "#e8eaf0", width: "100%", maxWidth: 300, justifyContent: "center" },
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

  return (
    <>
      <style>{`${FONT} *{box-sizing:border-box;margin:0;padding:0} body{background:#080a0f}`}</style>
      <div style={styles.app}>

        {page === "login" && (
          <div style={styles.login}>
            <div style={styles.loginLogo}>Qvintess</div>
            <button style={styles.gbtn} onClick={login}>
              <svg width="18" height="18" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              {t("Continue with Google", "Google से जारी रखें")}
            </button>
          </div>
        )}

        {page === "feed" && (
          <>
            <nav style={styles.nav}>
              <span style={styles.logo}>Qvintess</span>
              <button style={styles.lbtn} onClick={() => setLang((l) => (l === "EN" ? "HI" : "EN"))}>{lang}</button>
              <span style={styles.chip} onClick={() => me && goProfile(me, "feed")}>{me}</span>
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
              {filtered.length === 0 ? (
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
                  {profUser === me && (
                    <div style={{ fontFamily: "monospace", fontSize: 10, color: "#00e5c4", background: "rgba(0,229,196,0.08)", padding: "3px 10px", borderRadius: 20, display: "inline-block", marginBottom: 12 }}>
                      ● {t("You", "आप")}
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
      </div>
    </>
  );
}
