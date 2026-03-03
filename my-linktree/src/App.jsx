import React, { useState, useEffect, useRef } from "react";
import {
  Bell,
  Share2,
  MoreVertical,
  Instagram,
  Youtube,
  Mail,
  MessageCircle,
  X,
  Send,
  Sparkles,
  Loader2,
  RotateCcw,
  Trophy,
  User,
  Globe,
  Copy,
  Check,
  BookOpen,
  Lightbulb,
  ClipboardCheck,
} from "lucide-react";

// Impor Firebase
import { initializeApp } from "firebase/app";
import {
  getAuth,
  signInAnonymously,
  onAuthStateChanged,
  signInWithCustomToken,
} from "firebase/auth";
import {
  getFirestore,
  doc,
  setDoc,
  onSnapshot,
  updateDoc,
  getDoc,
  collection,
} from "firebase/firestore";

// --- KONFIGURASI FIREBASE (Canvas Environment) ---
// Menggunakan variabel global yang disediakan oleh lingkungan ini
const firebaseConfig = JSON.parse(__firebase_config);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId =
  typeof __app_id !== "undefined" ? __app_id : "sdit-bina-insan-app";

// URL Logo Gambar dari Google Drive
const LOGO_URL =
  "https://drive.google.com/uc?export=view&id=13xKYJNVnD9yLx1dSl60_Ik2vPlurDdA-";

const App = () => {
  const [user, setUser] = useState(null);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isGameOpen, setIsGameOpen] = useState(false);
  const [isAIFeaturesOpen, setIsAIFeaturesOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  // State Game
  const [gameMode, setGameMode] = useState("Offline");
  const [board, setBoard] = useState(Array(9).fill(null));
  const [xIsNext, setXIsNext] = useState(true);
  const [isBotThinking, setIsBotThinking] = useState(false);

  // State Online
  const [roomId, setRoomId] = useState("");
  const [currentRoom, setCurrentRoom] = useState(null);
  const [isJoining, setIsJoining] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  // State Chat & AI
  const [chatInput, setChatInput] = useState("");
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Halo! Ada yang bisa saya bantu terkait SDIT Bina Insan Parepare?",
    },
  ]);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const chatEndRef = useRef(null);
  const [motivation, setMotivation] = useState("");
  const [isMotivationLoading, setIsMotivationLoading] = useState(false);
  const [spmbTips, setSpmbTips] = useState("");
  const [isSpmbLoading, setIsSpmbLoading] = useState(false);

  // Perhitungan Pemenang
  const calculateWinner = (squares) => {
    const lines = [
      [0, 1, 2],
      [3, 4, 5],
      [6, 7, 8],
      [0, 3, 6],
      [1, 4, 7],
      [2, 5, 8],
      [0, 4, 8],
      [2, 4, 6],
    ];
    for (let [a, b, c] of lines) {
      if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c])
        return squares[a];
    }
    return null;
  };
  const winner = calculateWinner(board);
  const isDraw = !winner && board.every((s) => s !== null);

  // Logika Bot
  const getSmartBotMove = (currentBoard) => {
    const lines = [
      [0, 1, 2],
      [3, 4, 5],
      [6, 7, 8],
      [0, 3, 6],
      [1, 4, 7],
      [2, 5, 8],
      [0, 4, 8],
      [2, 4, 6],
    ];
    for (let [a, b, c] of lines) {
      const vals = [currentBoard[a], currentBoard[b], currentBoard[c]];
      if (
        vals.filter((v) => v === "O").length === 2 &&
        vals.filter((v) => v === null).length === 1
      )
        return [a, b, c][vals.indexOf(null)];
    }
    for (let [a, b, c] of lines) {
      const vals = [currentBoard[a], currentBoard[b], currentBoard[c]];
      if (
        vals.filter((v) => v === "X").length === 2 &&
        vals.filter((v) => v === null).length === 1
      )
        return [a, b, c][vals.indexOf(null)];
    }
    if (currentBoard[4] === null) return 4;
    const available = currentBoard
      .map((v, i) => (v === null ? i : null))
      .filter((v) => v !== null);
    return available[Math.floor(Math.random() * available.length)];
  };

  // 1. Inisialisasi Auth (MANDATORY RULE 3)
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (
          typeof __initial_auth_token !== "undefined" &&
          __initial_auth_token
        ) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (e) {
        console.error("Firebase auth error:", e);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, setUser);
    return () => unsubscribe();
  }, []);

  // 2. Sinkronisasi Online Game (MANDATORY RULE 1 & 2)
  useEffect(() => {
    if (!user || gameMode !== "Online" || !roomId) return;
    const ref = doc(
      db,
      "artifacts",
      appId,
      "public",
      "data",
      "tic-tac-toe",
      roomId.toUpperCase(),
    );
    const unsubscribe = onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setCurrentRoom(data);
          setBoard(data.board);
          setXIsNext(data.xIsNext);
        }
      },
      (err) => console.error("Firestore error:", err),
    );
    return () => unsubscribe();
  }, [gameMode, roomId, user]);

  useEffect(() => {
    if (gameMode === "PvE" && !xIsNext && !winner && !isDraw) {
      setIsBotThinking(true);
      const timer = setTimeout(() => {
        const move = getSmartBotMove(board);
        if (move !== undefined) {
          const newBoard = board.slice();
          newBoard[move] = "O";
          setBoard(newBoard);
          setXIsNext(true);
        }
        setIsBotThinking(false);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [xIsNext, gameMode, board, winner, isDraw]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 3000);
  };

  const handleWhatsappLink = () => {
    const url =
      "https://api.whatsapp.com/send?phone=6282396578994&text=Saya%20ingin%20mendapatkan%20informasi%20lebih%20lanjut%20tentang%20Sistem%20Penerimaan%20Murid%20Baru%20(SPMB)%20Tahun%20Ajaran%202026%2F2027%20di%20Sekolah%20Islam%20Terpadu%20BINA%20INSAN%20PAREPARE.%20Berikut%20adalah%20data%20saya%3A%0A%0ANama%20Wali%20Murid%3A%20%5BNama%20Anda%5D%0ANama%20Calon%20Siswa%3A%20%5BNama%20Anak%20Anda%5D%0AJenjang%3A%20%5BTK%2FSD%2FSMP%5D%0ATanggal%20Lahir%20Calon%20Siswa%3A%20%5BDD-MM-YYYY%5D%0A%0AMohon%20informasi%20lebih%20%C2%A0lanjut.";
    window.open(url, "_blank");
  };

  const handleClickSquare = async (i) => {
    if (winner || board[i] || isBotThinking) return;
    if (gameMode === "Online") {
      if (!currentRoom || !user) return;
      const mySymbol = user.uid === currentRoom.playerX ? "X" : "O";
      if (
        (xIsNext && mySymbol !== "X") ||
        (!xIsNext && mySymbol !== "O") ||
        (mySymbol === "O" && !currentRoom.playerO)
      )
        return;
      const newBoard = board.slice();
      newBoard[i] = mySymbol;
      await updateDoc(
        doc(
          db,
          "artifacts",
          appId,
          "public",
          "data",
          "tic-tac-toe",
          roomId.toUpperCase(),
        ),
        { board: newBoard, xIsNext: !xIsNext },
      );
    } else {
      const newBoard = board.slice();
      newBoard[i] = xIsNext ? "X" : "O";
      setBoard(newBoard);
      setXIsNext(!xIsNext);
    }
  };

  const handleCreateRoom = async () => {
    if (!user) return;
    const id = Math.random().toString(36).substring(2, 8).toUpperCase();
    await setDoc(
      doc(db, "artifacts", appId, "public", "data", "tic-tac-toe", id),
      {
        roomId: id,
        playerX: user.uid,
        playerO: null,
        board: Array(9).fill(null),
        xIsNext: true,
      },
    );
    setRoomId(id);
  };

  const handleJoinRoom = async (e) => {
    e.preventDefault();
    if (!user || !roomId) return;
    const id = roomId.trim().toUpperCase();
    const ref = doc(
      db,
      "artifacts",
      appId,
      "public",
      "data",
      "tic-tac-toe",
      id,
    );
    const snap = await getDoc(ref);
    if (snap.exists()) {
      if (!snap.data().playerO && snap.data().playerX !== user.uid) {
        await updateDoc(ref, { playerO: user.uid });
      }
      setRoomId(id);
    }
  };

  const callGemini = async (prompt, systemInstruction) => {
    const apiKey = "";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`;
    const payload = {
      contents: [{ parts: [{ text: prompt }] }],
      systemInstruction: { parts: [{ text: systemInstruction }] },
    };
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      return data.candidates?.[0]?.content?.parts?.[0]?.text;
    } catch (error) {
      return null;
    }
  };

  const generateMotivation = async () => {
    setIsMotivationLoading(true);
    const result = await callGemini(
      "Berikan motivasi islami pendek untuk anak SD.",
      "Motivator SDIT Bina Insan.",
    );
    if (result) setMotivation(result);
    setIsMotivationLoading(false);
  };

  const generateSpmbTips = async (kategori) => {
    setIsSpmbLoading(true);
    const result = await callGemini(
      `Tips persiapan ${kategori} masuk SDIT.`,
      "Konsultan pendidikan.",
    );
    if (result) setSpmbTips(result);
    setIsSpmbLoading(false);
  };

  const handleSendChat = async (e) => {
    e.preventDefault();
    if (!chatInput.trim() || isChatLoading) return;
    const txt = chatInput;
    setMessages((p) => [...p, { role: "user", text: txt }]);
    setChatInput("");
    setIsChatLoading(true);
    const reply = await callGemini(
      txt,
      "Anda adalah asisten AI resmi SDIT Bina Insan Parepare.",
    );
    setMessages((p) => [
      ...p,
      { role: "assistant", text: reply || "Maaf, asisten sedang sibuk." },
    ]);
    setIsChatLoading(false);
  };

  const copyRoomCode = () => {
    const el = document.createElement("input");
    el.value = roomId;
    document.body.appendChild(el);
    el.select();
    document.execCommand("copy");
    document.body.removeChild(el);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  const mySymbol = currentRoom
    ? user?.uid === currentRoom.playerX
      ? "X"
      : "O"
    : xIsNext
      ? "X"
      : "O";
  const isMyTurn =
    gameMode === "Online"
      ? (xIsNext && mySymbol === "X") || (!xIsNext && mySymbol === "O")
      : gameMode === "PvE"
        ? xIsNext
        : true;

  return (
    <div className="min-h-screen bg-[#1c2128] flex justify-center items-start sm:items-center p-0 sm:p-8 font-sans selection:bg-teal-500/30 overflow-x-hidden">
      {toastMessage && (
        <div className="fixed top-10 left-1/2 -translate-x-1/2 z-[100] bg-teal-600 text-white px-6 py-3 rounded-full shadow-2xl font-black text-xs animate-in slide-in-from-top-4 duration-300 border border-white/20">
          {toastMessage}
        </div>
      )}

      <div className="w-full max-w-[450px] bg-[#2d333b] text-white flex flex-col items-center px-6 py-10 shadow-2xl sm:rounded-[3rem] min-h-screen sm:min-h-[850px] relative border border-white/5">
        {/* Header */}
        <div className="w-full flex justify-between mb-8 px-2">
          <div className="bg-white/10 px-3 py-1.5 rounded-full text-[10px] font-bold text-teal-400 uppercase border border-white/5">
            {user ? `ID: ${user.uid.substring(0, 6)}...` : "Connecting..."}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => showToast("Notifikasi diaktifkan! ✅")}
              className="bg-white/10 p-2.5 rounded-full hover:bg-white/20 transition-all text-white border-0 cursor-pointer"
            >
              <Bell size={18} />
            </button>
            <button
              onClick={() => showToast("Tautan disalin! 📋")}
              className="bg-white/10 p-2.5 rounded-full hover:bg-white/20 transition-all text-white border-0 cursor-pointer"
            >
              <Share2 size={18} />
            </button>
          </div>
        </div>

        {/* Profil */}
        <div className="flex flex-col items-center text-center mb-10">
          <div className="w-32 h-32 mb-6 relative">
            <div className="absolute inset-0 bg-teal-500/20 rounded-full blur-xl animate-pulse"></div>
            <div className="relative w-full h-full bg-white rounded-full p-1.5 flex items-center justify-center shadow-2xl border-4 border-[#2d333b] overflow-hidden">
              <img
                src={LOGO_URL}
                alt="Logo"
                className="w-full h-full object-contain rounded-full"
              />
            </div>
          </div>
          <h1 className="text-xl font-black uppercase leading-tight mb-2 text-center">
            SDIT BINA INSAN PAREPARE
          </h1>
          <p className="text-[11px] text-gray-400 italic">
            "Membentuk Generasi Qur'ani, Cerdas, dan Berakhlak Mulia"
          </p>
        </div>

        {/* Tombol AI */}
        <div className="w-full flex gap-3 mb-6">
          <button
            onClick={() => setIsChatOpen(true)}
            className="flex-1 bg-gradient-to-br from-teal-600 to-emerald-700 py-6 px-4 rounded-2xl shadow-xl flex flex-col items-center justify-center gap-2 hover:brightness-110 active:scale-95 transition-all text-white border-0 cursor-pointer"
          >
            <Sparkles className="text-yellow-300" size={20} />
            <span className="font-black text-[10px] uppercase">
              Tanya ✨ AI
            </span>
          </button>
          <button
            onClick={() => setIsAIFeaturesOpen(true)}
            className="flex-1 bg-gradient-to-br from-indigo-600 to-blue-700 py-6 px-4 rounded-2xl shadow-xl flex flex-col items-center justify-center gap-2 hover:brightness-110 active:scale-95 transition-all text-white border-0 cursor-pointer"
          >
            <Lightbulb className="text-yellow-200" size={20} />
            <span className="font-black text-[10px] uppercase">
              Fitur ✨ Pintar
            </span>
          </button>
        </div>

        {/* Links Utama */}
        <div className="w-full space-y-4 mb-12">
          <button
            onClick={handleWhatsappLink}
            className="w-full group bg-white text-gray-900 px-6 py-6 rounded-2xl font-black text-sm shadow-xl hover:bg-gray-100 flex justify-between items-center border-0 cursor-pointer transition-all active:scale-95"
          >
            <div className="w-5" />
            <span className="flex-1 text-center font-bold">
              Informasi SPMB (Sistem Penerimaan Murid Baru)
            </span>
            <MoreVertical size={18} className="text-gray-300" />
          </button>

          <button
            onClick={() =>
              window.open(
                "https://www.youtube.com/@sitbinainsanparepare4104",
                "_blank",
              )
            }
            className="w-full group bg-white text-gray-900 px-6 py-6 rounded-2xl font-black text-sm shadow-xl hover:bg-gray-100 flex justify-between items-center border-0 cursor-pointer transition-all active:scale-95 text-center"
          >
            <div className="w-5" />
            <span className="flex-1 text-center font-bold">
              Youtube Channel
            </span>
            <MoreVertical size={18} className="text-gray-300" />
          </button>

          <button
            onClick={() => {
              setIsGameOpen(true);
              setBoard(Array(9).fill(null));
              setXIsNext(true);
            }}
            className="w-full group bg-orange-500 text-white px-6 py-6 rounded-2xl font-black text-sm shadow-xl hover:bg-orange-600 flex justify-between items-center animate-pulse border-0 cursor-pointer"
          >
            <div className="w-5 shrink-0" />
            <span className="flex-1 text-center uppercase tracking-wider font-bold">
              AYO MAIN GAME Tic-Tac-Toe ONLINE! 🎮
            </span>
            <MoreVertical size={18} className="text-orange-200" />
          </button>
        </div>

        {/* Ikon Sosial */}
        <div className="flex gap-8 mb-12 opacity-60">
          <Instagram
            size={22}
            className="hover:text-teal-400 cursor-pointer hover:scale-110"
            onClick={() =>
              window.open(
                "https://instagram.com/sditbinainsanparepare",
                "_blank",
              )
            }
          />
          <Youtube
            size={22}
            className="hover:text-teal-400 cursor-pointer hover:scale-110"
            onClick={() =>
              window.open(
                "https://www.youtube.com/@sitbinainsanparepare4104",
                "_blank",
              )
            }
          />
          <MessageCircle
            size={22}
            className="hover:text-teal-400 cursor-pointer hover:scale-110"
            onClick={handleWhatsappLink}
          />
          <Mail
            size={22}
            className="hover:text-teal-400 cursor-pointer hover:scale-110"
            onClick={() =>
              window.open("mailto:restu@sditbinainsanparepare.sch.id", "_blank")
            }
          />
        </div>

        <div className="mt-auto text-[10px] font-black text-gray-600 uppercase opacity-50 text-center">
          generated by TIM Humas
        </div>

        {/* --- MODAL GAME --- */}
        {isGameOpen && (
          <div className="absolute inset-0 bg-[#1c2128] z-50 flex flex-col sm:rounded-[3rem] overflow-hidden text-white animate-in slide-in-from-bottom duration-500">
            <div className="p-6 bg-[#2d333b] border-b border-white/5 flex justify-between items-center shadow-lg text-white text-left">
              <div className="flex items-center gap-3 text-left">
                <div className="bg-orange-500 p-2.5 rounded-xl shadow-lg">
                  <Globe size={20} />
                </div>
                <h3 className="font-black text-sm uppercase">Tic-Tac-Toe</h3>
              </div>
              <button
                onClick={() => {
                  setIsGameOpen(false);
                  setGameMode("Offline");
                }}
                className="p-2.5 bg-transparent border-0 text-white cursor-pointer"
              >
                <X size={24} />
              </button>
            </div>
            <div className="flex-1 flex flex-col items-center justify-center p-6 bg-gradient-to-b from-transparent to-black/20">
              <div className="flex bg-white/5 p-1 rounded-2xl mb-10 border border-white/10">
                {["Offline", "PvE", "Online"].map((m) => (
                  <button
                    key={m}
                    onClick={() => {
                      setGameMode(m);
                      setBoard(Array(9).fill(null));
                      setXIsNext(true);
                      setRoomId("");
                    }}
                    className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase transition-all border-0 cursor-pointer ${gameMode === m ? "bg-indigo-600 text-white" : "text-gray-500"}`}
                  >
                    {m === "PvE" ? "Vs Bot" : m}
                  </button>
                ))}
              </div>

              {gameMode === "Online" && !roomId ? (
                <div className="text-center space-y-6">
                  <h4 className="text-xl font-black uppercase">Main Online</h4>
                  <button
                    onClick={handleCreateRoom}
                    className="w-full bg-teal-600 py-6 px-12 rounded-2xl font-black uppercase border-0 cursor-pointer tracking-widest"
                  >
                    BUAT ROOM
                  </button>
                  <form onSubmit={handleJoinRoom} className="flex gap-2">
                    <input
                      type="text"
                      value={roomId}
                      onChange={(e) => setRoomId(e.target.value.toUpperCase())}
                      placeholder="KODE ROOM"
                      className="flex-1 bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-center text-white"
                    />
                    <button
                      type="submit"
                      disabled={!roomId}
                      className="bg-white text-black px-8 rounded-2xl font-black border-0 text-center"
                    >
                      JOIN
                    </button>
                  </form>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  {gameMode === "Online" && roomId && (
                    <div className="w-full bg-white/5 p-4 rounded-2xl mb-6 border border-white/10 flex justify-between items-center text-left">
                      <div>
                        <p className="text-[9px] font-black text-gray-500">
                          KODE ROOM
                        </p>
                        <p className="text-xl font-black text-orange-400">
                          {roomId}
                        </p>
                      </div>
                      <button
                        onClick={copyRoomCode}
                        className="p-2 hover:bg-white/10 rounded-lg text-teal-400 transition-all"
                      >
                        {copySuccess ? <Check size={18} /> : <Copy size={18} />}
                      </button>
                    </div>
                  )}

                  <div className="mb-10 text-center min-h-[100px] flex flex-col justify-center animate-in fade-in duration-500">
                    {winner ? (
                      <div className="flex flex-col items-center gap-3 text-center">
                        <Trophy className="text-yellow-400" size={48} />
                        <div className="text-3xl font-black text-emerald-400 tracking-tighter uppercase text-center">
                          {winner === "X" ? "X MENANG!" : "O MENANG!"}
                        </div>
                      </div>
                    ) : isDraw ? (
                      <div className="text-2xl font-black text-amber-400 italic tracking-[0.2em] text-center uppercase">
                        SERI!
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-3 text-center text-left">
                        <div
                          className={`px-6 py-2 rounded-full border-2 transition-all duration-500 ${isMyTurn ? "bg-orange-500/20 border-orange-500 shadow-lg" : "bg-white/5 border-white/10 opacity-50"}`}
                        >
                          <span className="text-lg font-black tracking-[0.2em] uppercase text-center">
                            {isMyTurn
                              ? "GILIRAN ANDA"
                              : gameMode === "PvE"
                                ? "BOT BERPIKIR"
                                : "GILIRAN LAWAN"}
                          </span>
                        </div>
                        {isBotThinking && (
                          <div className="text-[10px] text-orange-400 animate-pulse font-black uppercase">
                            Bot sedang beraksi...
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-3 bg-white/5 p-4 rounded-[2.5rem] border border-white/10 shadow-2xl relative">
                    {board.map((sq, i) => (
                      <button
                        key={i}
                        onClick={() => handleClickSquare(i)}
                        disabled={winner || isDraw || !isMyTurn || sq}
                        className={`h-20 w-20 rounded-2xl text-4xl font-black transition-all transform active:scale-90 border-0 cursor-pointer ${!sq ? "bg-white/5 hover:bg-white/10 border border-white/5" : "bg-[#2d333b] border-2 border-white/10"} ${sq === "X" ? "text-blue-400" : "text-rose-400"}`}
                      >
                        {sq}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={resetGame}
                    className="mt-8 flex items-center gap-2 font-black text-[10px] text-white/50 hover:text-white transition-all bg-transparent border-0 cursor-pointer uppercase tracking-widest"
                  >
                    <RotateCcw size={14} /> RESET
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Modal Fitur Pintar */}
        {isAIFeaturesOpen && (
          <div className="absolute inset-0 bg-[#1c2128] z-[60] flex flex-col sm:rounded-[3rem] overflow-hidden text-white animate-in slide-in-from-bottom duration-500">
            <div className="p-6 bg-[#2d333b] border-b border-white/5 flex justify-between items-center shadow-lg text-white text-left">
              <div className="flex items-center gap-3 text-left">
                <div className="bg-indigo-600 p-2.5 rounded-xl shadow-lg">
                  <Lightbulb size={20} className="text-white" />
                </div>
                <h3 className="font-black text-sm uppercase tracking-tighter text-left">
                  Fitur Pintar ✨ AI
                </h3>
              </div>
              <button
                onClick={() => setIsAIFeaturesOpen(false)}
                className="p-2.5 bg-transparent border-0 hover:bg-white/10 rounded-full transition-colors active:scale-90 text-white cursor-pointer text-right"
              >
                <X size={24} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="bg-white/5 p-6 rounded-[2rem] border border-white/10 space-y-4 text-center">
                <div className="flex items-center gap-3 mb-2 text-left text-indigo-400">
                  <BookOpen size={20} />
                  <h4 className="font-black text-xs uppercase tracking-widest text-left">
                    Motivasi ✨ Islami
                  </h4>
                </div>
                {motivation && (
                  <div className="bg-black/20 p-4 rounded-xl text-sm italic text-gray-200 border-l-4 border-indigo-500 text-left">
                    {motivation}
                  </div>
                )}
                <button
                  onClick={generateMotivation}
                  disabled={isMotivationLoading}
                  className="w-full bg-indigo-600 py-3 rounded-xl text-[10px] font-black uppercase text-white border-0 cursor-pointer hover:bg-indigo-700 transition-all"
                >
                  {isMotivationLoading ? (
                    <Loader2 className="animate-spin" size={14} />
                  ) : (
                    "Generate ✨ Sekarang"
                  )}
                </button>
              </div>
              <div className="bg-white/5 p-6 rounded-[2rem] border border-white/10 space-y-4 text-center text-left">
                <div className="flex items-center gap-3 mb-2 text-left text-emerald-400">
                  <ClipboardCheck size={20} />
                  <h4 className="font-black text-xs uppercase tracking-widest text-left">
                    Persiapan ✨ SPMB
                  </h4>
                </div>
                {spmbTips && (
                  <div className="bg-black/20 p-4 rounded-xl text-xs text-gray-200 whitespace-pre-wrap text-left">
                    {spmbTips}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2 text-white text-center">
                  <button
                    onClick={() => generateSpmbTips("Wawancara Orang Tua")}
                    className="bg-white/5 hover:bg-white/10 py-3 rounded-xl text-[9px] font-bold uppercase border border-white/10 text-white cursor-pointer"
                  >
                    Tips ✨ Wawancara
                  </button>
                  <button
                    onClick={() => generateSpmbTips("Observasi Anak")}
                    className="bg-white/5 hover:bg-white/10 py-3 rounded-xl text-[9px] font-bold uppercase border border-white/10 text-white cursor-pointer"
                  >
                    Tips ✨ Observasi
                  </button>
                </div>
                {isSpmbLoading && (
                  <div className="flex justify-center">
                    <Loader2
                      className="animate-spin text-emerald-500"
                      size={16}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Modal Chat AI */}
        {isChatOpen && (
          <div className="absolute inset-0 bg-[#1c2128] z-[60] flex flex-col sm:rounded-[3rem] animate-in slide-in-from-bottom duration-500 overflow-hidden text-white text-left text-left">
            <div className="p-6 bg-[#2d333b] border-b border-white/5 flex justify-between items-center text-white shadow-xl text-left">
              <div className="flex items-center gap-3 text-left">
                <div className="bg-teal-600 p-2.5 rounded-xl shadow-lg">
                  <Sparkles
                    size={20}
                    className="text-yellow-300 animate-pulse"
                  />
                </div>
                <div className="text-left">
                  <h3 className="font-black text-sm uppercase tracking-tighter text-left">
                    Asisten AI Bina Insan
                  </h3>
                  <div className="flex items-center gap-1.5 mt-1 text-left text-left">
                    <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.8)] text-left"></div>
                    <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-widest text-left">
                      Online
                    </span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setIsChatOpen(false)}
                className="p-2.5 bg-transparent border-0 hover:bg-white/10 rounded-full transition-colors active:scale-90 text-white cursor-pointer text-right text-right"
              >
                <X size={24} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-gradient-to-b from-transparent to-black/10 text-left text-left">
              {messages.map((msg, i) => (
                <div
                  key={i}
                  className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"} animate-in slide-in-from-bottom-2 duration-300 text-white`}
                >
                  <div
                    className={`max-w-[85%] p-4 rounded-[1.5rem] text-sm leading-relaxed shadow-sm break-words whitespace-pre-wrap ${msg.role === "user" ? "bg-teal-700 text-white rounded-tr-none" : "bg-white/10 text-gray-100 rounded-tl-none border border-white/5 backdrop-blur-sm"} text-left text-left`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}
              {isChatLoading && (
                <div className="flex justify-start text-left text-left text-left text-left">
                  <div className="bg-white/5 px-5 py-4 rounded-2xl rounded-tl-none border border-white/10 flex items-center gap-3 shadow-inner text-white text-left text-left">
                    <Loader2 size={16} className="animate-spin text-teal-400" />
                    <span className="text-[11px] text-gray-400 font-black uppercase tracking-widest text-center text-center">
                      Berpikir...
                    </span>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>
            <form
              onSubmit={handleSendChat}
              className="p-6 bg-[#2d333b] border-t border-white/5 shadow-inner"
            >
              <div className="relative flex items-center text-white text-left text-left text-left">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Tanyakan sesuatu..."
                  className="w-full bg-white/5 border border-white/10 rounded-2xl py-6 px-6 pr-16 text-sm focus:outline-none focus:border-teal-500 transition-all placeholder:text-gray-600 font-medium text-white text-left text-left"
                />
                <button
                  type="submit"
                  disabled={!chatInput.trim() || isChatLoading}
                  className="absolute right-2.5 p-4 bg-teal-600 rounded-xl text-white disabled:opacity-50 transition-all hover:bg-teal-700 active:scale-90 shadow-lg border-0 cursor-pointer text-white text-right text-right"
                >
                  <Send size={20} />
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default App;
