import { useState, useEffect, useRef } from "react";
import { artworksData } from "./museumData";


// 館內 9 件展品在長廊中的水平百分比位置（頭頂會自動打上 light.png 聚光燈）
const EXHIBIT_POSITIONS = [
  { id: 1, type: "statue", leftPercent: 4, src: "/images/masterpiece/David.png", alt: "大衛像" },
  { id: 2, type: "frame", leftPercent: 20, src: "/images/masterpiece/La Gioconda(Moona Lisa).png", alt: "蒙娜麗莎" },
  { id: 3, type: "statue", leftPercent: 10, src: "/images/masterpiece/Le Penseur(The Thinker).png", alt: "沉思者" },
  { id: 4, type: "frame", leftPercent: 26.5, src: "/images/masterpiece/The Starry Night.png", alt: "星夜" },
  { id: 5, type: "frame", leftPercent: 33, src: "/images/masterpiece/蘆屋的《向日葵》.png", alt: "蘆屋的《向日葵》" },
  { id: 6, type: "frame", leftPercent: 43.2, src: "/images/masterpiece/Meisje met de pare (戴珍珠耳環的少女).png", alt: "戴珍珠耳環的少女" },
  { id: 7, type: "frame", leftPercent: 50, src: "/images/masterpiece/《富嶽三十六景》〈神奈川沖浪裏〉.png", alt: "神奈川沖浪裏" },
  { id: 8, type: "frame", leftPercent: 57.5, src: "/images/masterpiece/《富嶽三十六景》〈凱風快晴〉.png", alt: "凱風快晴" },
  { id: 9, type: "statue", leftPercent: 70, src: "/images/masterpiece/翠玉白菜.png", alt: "翠玉白菜" },
  { id: 10, type: "outdoor", leftPercent: 91.5, src: "/images/masterpiece/金字塔.png", alt: "吉薩金字塔" }
];

export default function GalleryPage({ hasStarted, onStart }) {
  const WORLD_WIDTH = 6300; // 加長走廊寬度，讓背景原比例舒展、窗戶不擠在一起
  const [worldX, setWorldX] = useState(160);
  const [direction, setDirection] = useState("right");
  const [isWalking, setIsWalking] = useState(false);
  const [isLookingBack, setIsLookingBack] = useState(false);
  const [activeArtId, setActiveArtId] = useState(null);
  const [selectedArt, setSelectedArt] = useState(null);
  const [showGuide, setShowGuide] = useState(true);
  const [viewportWidth, setViewportWidth] = useState(window.innerWidth);
  const [zone, setZone] = useState("indoor"); // "indoor" 館內 | "outdoor" 戶外沙漠
  const [zoneToast, setZoneToast] = useState("");
  const toastTimerRef = useRef(null);

  // 1. 預留場景背景狀態（預設天空，未來切換沙漠只需呼叫 setSkyBg("/images/background/desert.jpg")）
  const [skyBg, setSkyBg] = useState("/images/background/sky.jpg");
  const [skyTimeOffset, setSkyTimeOffset] = useState(0);
  const skyMeasureRef = useRef(null);
  const pointerDirRef = useRef(null);
  const keyDirRef = useRef(null);
  const stageRef = useRef(null);
  const idleTimerRef = useRef(null);

  useEffect(() => {
    const handleResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // 2. 像素定格風：每隔 400 毫秒跳一格（24px），播完一整張原圖才歸零循環
  useEffect(() => {
    const STEP_PX = 16;
    const INTERVAL_MS = 400;

    const timerId = setInterval(() => {
      const fullWidth = skyMeasureRef.current ? skyMeasureRef.current.offsetWidth : 0;
      setSkyTimeOffset((prev) => {
        const next = prev + STEP_PX;
        return fullWidth > 0 && next >= fullWidth ? next - fullWidth : next;
      });
    }, INTERVAL_MS);

    return () => clearInterval(timerId);
  }, [skyBg]);

  // 閒置 10 秒後重新顯示提示文字
  const startIdleTimer = () => {
    clearTimeout(idleTimerRef.current);
    idleTimerRef.current = setTimeout(() => {
      setShowGuide(true);
    }, 10000);
  };

  useEffect(() => {
    if (hasStarted) startIdleTimer();
    return () => clearTimeout(idleTimerRef.current);
  }, [hasStarted]);

  // 人物移動迴圈
  useEffect(() => {
    if (!hasStarted) return;
    let animationFrameId;

    const updatePosition = () => {
      const activeDir = pointerDirRef.current || keyDirRef.current;
      if (activeDir && !selectedArt) {
        const speed = 3;
        setWorldX((prev) => {
          if (activeDir === "left") {
            return Math.max(80, prev - speed);
          } else {
            return Math.min(WORLD_WIDTH - 120, prev + speed);
          }
        });
      }
      animationFrameId = requestAnimationFrame(updatePosition);
    };

    animationFrameId = requestAnimationFrame(updatePosition);
    return () => cancelAnimationFrame(animationFrameId);
  }, [hasStarted, selectedArt]);

  // 偵測人物是否走到某件展品前面，以及是否跨過破牆進出戶外沙漠區
  useEffect(() => {
    const charPercent = (worldX / WORLD_WIDTH) * 100;
    const nearby = EXHIBIT_POSITIONS.find((item) => Math.abs(item.leftPercent - charPercent) < 5);
    setActiveArtId(nearby ? nearby.id : null);

    // 85% 為破牆分界線：往右跨出提示進入沙漠，往左走回提示返回館內
    const currentZone = charPercent >= 82 ? "outdoor" : "indoor";
    if (currentZone !== zone) {
      setZone(currentZone);
      setZoneToast(
        currentZone === "outdoor"
          ? "戶外沙漠遺址區"
          : "文藝廊道室內展廳"
      );
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => {
        setZoneToast("");
      }, 2000); // 顯示 3 秒後自動淡出消失
    }
  }, [worldX, zone]);

  // 鍵盤操作監聽（保留原本 A / D / 左右鍵走動 + W 鍵查看與關閉）
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!hasStarted) return;
      if (["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) return;

      const key = e.key.toLowerCase();

      if (selectedArt) {
        if (key === "w" || e.key === "ArrowUp" || e.key === "Escape") {
          setSelectedArt(null);
        }
        return;
      }

      if (key === "a" || e.key === "ArrowLeft") {
        keyDirRef.current = "left";
        setDirection("left");
        setIsWalking(true);
        setIsLookingBack(false);
        setShowGuide(false);
        clearTimeout(idleTimerRef.current);
      } else if (key === "d" || e.key === "ArrowRight") {
        keyDirRef.current = "right";
        setDirection("right");
        setIsWalking(true);
        setIsLookingBack(false);
        setShowGuide(false);
        clearTimeout(idleTimerRef.current);
      } else if (key === "w" || e.key === "ArrowUp") {
        keyDirRef.current = null;
        pointerDirRef.current = null;
        setIsWalking(false);
        setIsLookingBack(true);
        clearTimeout(idleTimerRef.current);
        if (activeArtId !== null) {
          openArtwork(activeArtId);
        }
      }
    };

    const handleKeyUp = (e) => {
      const key = e.key.toLowerCase();
      if (key === "a" || e.key === "ArrowLeft" || key === "d" || e.key === "ArrowRight") {
        keyDirRef.current = null;
        if (!pointerDirRef.current) {
          setIsWalking(false);
          startIdleTimer();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [hasStarted, activeArtId, selectedArt]);

  // 滑鼠 / 手指按住移動控制
  const handlePointerDown = (e) => {
    if (!hasStarted || selectedArt) return;
    if (e.target.closest(".art-frame") || e.target.closest(".interact-prompt")) return;

    const rect = stageRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const dir = clickX < rect.width / 2 ? "left" : "right";

    pointerDirRef.current = dir;
    setDirection(dir);
    setIsWalking(true);
    setIsLookingBack(false);
    setShowGuide(false);
    clearTimeout(idleTimerRef.current);
  };

  const stopPointerWalking = () => {
    pointerDirRef.current = null;
    if (!keyDirRef.current) {
      setIsWalking(false);
      startIdleTimer();
    }
  };

  const openArtwork = (id) => {
    pointerDirRef.current = null;
    keyDirRef.current = null;
    setIsWalking(false);
    setIsLookingBack(true);
    const art = artworksData.find((a) => a.id === id);
    if (art) setSelectedArt(art);
  };

  const maxCameraScroll = Math.max(0, WORLD_WIDTH - viewportWidth);
  const cameraOffset = Math.min(maxCameraScroll, Math.max(0, worldX - viewportWidth / 2));

  let charGif = "/images/character/stand.gif";
  if (isLookingBack) {
    charGif = "/images/character/back.gif";
  } else if (isWalking) {
    charGif = direction === "left" ? "/images/character/walking_left.gif" : "/images/character/walking_right.gif";
  }

  return (
    <main
      ref={stageRef}
      className="gallery-section parallax-stage"
      onPointerDown={handlePointerDown}
      onPointerUp={stopPointerWalking}
      onPointerLeave={stopPointerWalking}
      onPointerCancel={stopPointerWalking}
    >
      {/* 1. Start 封面畫面 */}
      {!hasStarted && (
        <div className="start-overlay">
          <div className="start-card">
            <img src="/images/title.png" alt="好像素博物館" className="start-title-img" />
            <p className="start-subtitle">PIXEL ART &amp; CLASSICAL MASTERPIECE MUSEUM</p>
            <div className="start-rules">
              <p>🕹️ <strong>移動方式：</strong>按住畫面「左／右側」或使用鍵盤「A、D / 左右鍵」移動</p>
              <p>🖼️ <strong>參觀展品：</strong>走到作品前，按「W / ↑ 鍵」或直接點擊作品即可查看介紹</p>
              <p>🛍️ <strong>紀念品店：</strong>登入會員後可選購限定周邊商品</p>
            </div>
            <button type="button" className="btn-start-game" onClick={onStart}>
              ▶ START
            </button>
          </div>
        </div>
      )}

      {/* 2. 遠景天空層：加上 cameraOffset 的一半（遠景視差）或 1 倍（完全同步世界），就不會倒退 */}
      <div
        className="parallax-sky-layer"
        style={{
          backgroundImage: `url("${skyBg}")`,
          backgroundPositionX: `-${cameraOffset *1 + skyTimeOffset}px`
        }}
      >
        {/* 隱形量測尺：自動算出目前視窗高度下，原圖等比例縮放後的真實寬度 */}
        <img
          ref={skyMeasureRef}
          src={skyBg}
          alt=""
          style={{ height: "100%", width: "auto", opacity: 0, pointerEvents: "none" }}
        />
      </div>

      {/* 3. 中景層：原比例手繪長背景 + 展品與頭頂自動聚光燈 */}
      <div
        className="parallax-world-layer"
        style={{
          width: `${WORLD_WIDTH}px`,
          transform: `translate3d(-${cameraOffset}px, 0, 0)`
        }}
      >
        <div className="handdrawn-bg" />
        <div className="wall-break-bg" />

                {EXHIBIT_POSITIONS.map((item) => (
          <div
            key={item.id}
            className="exhibit-spot"
            style={{ left: `${item.leftPercent}%` }}
          >
            {/* 只有館內展品才打聚光燈，戶外金字塔不打燈 */}
            {item.type !== "outdoor" && (
              <img
                src="/images/background/light.png"
                alt=""
                className="exhibit-spotlight"
                draggable="false"
              />
            )}

            {/* 展品本體 */}
            <div
              className={`art-frame ${
                item.type === "outdoor"
                  ? "outdoor-item"
                  : item.type === "statue"
                  ? "statue-item"
                  : "wall-frame"
              }`}
              onClick={(e) => {
                e.stopPropagation();
                openArtwork(item.id);
              }}
            >
              <img
                src={item.src}
                alt={item.alt}
                className={
                  item.type === "outdoor"
                    ? "outdoor-img"
                    : item.type === "statue"
                    ? "statue-img"
                    : "frame-img"
                }
              />
            </div>
          </div>
        ))}

        {/* 4. 人物角色層 */}
        <div
          className={`character ${!isWalking && !isLookingBack && direction === "left" ? "face-left" : ""}`}
          style={{ left: `${worldX}px` }}
        >
          <img id="char-img" src={charGif} alt="參觀者" draggable="false" />
          {activeArtId && (
            <button
              type="button"
              className="interact-prompt visible"
              onClick={(e) => {
                e.stopPropagation();
                openArtwork(activeArtId);
              }}
            >
              點擊查看
            </button>
          )}
        </div>
      </div>

      {/* 進出戶外沙漠區 / 室內展廳的動態提示橫幅 */}
      {hasStarted && zoneToast && (
        <div className="zone-banner-toast">
          {zoneToast}
        </div>
      )}

      {/* 底部操作提示 */}
      {hasStarted && showGuide && (
        <div className="guide-text blink-animation">
          &lt;&lt; 按住畫面左右側，或使用 A、D / 左右鍵移動，按 W / ↑ 查看介紹 &gt;&gt;
        </div>
      )}

      {/* 畫作資訊彈窗 (Modal) */}
      {selectedArt && (
        <div className="modal" onClick={() => setSelectedArt(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="close-btn" onClick={() => setSelectedArt(null)}>
              &times;
            </button>
            <div className="modal-body">
              <div className="modal-image">
                <img src={selectedArt.imageSrc} alt={selectedArt.titleCN} />
              </div>
              <div className="modal-details">
                <h2>{selectedArt.titleCN}</h2>
                <h4>{selectedArt.titleEN}</h4>
                <ul className="info-list">
                  <li><strong>作者：</strong>{selectedArt.artist}</li>
                  <li><strong>創作時間：</strong>{selectedArt.year}</li>
                  <li><strong>現存地點：</strong>{selectedArt.location}</li>
                </ul>
                <p className="description">{selectedArt.description}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}