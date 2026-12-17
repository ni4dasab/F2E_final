import { useState } from "react";
import { artworksData } from "./museumData";

const CATEGORIES = [
  { key: "all", label: "全部藏品" },
  { key: "western-painting", label: "西方經典油畫" },
  { key: "ukiyoe", label: "東方浮世繪版畫" },
  { key: "sculpture", label: "立體雕塑與古文物" }
];

export default function StoragePage() {
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  // 記錄目前點開的彈窗是否切換為「真跡原圖模式」
  const [isModalReal, setIsModalReal] = useState(false);
  // 記錄目前點開查看詳細介紹的作品
  const [selectedArt, setSelectedArt] = useState(null);

  const openArtworkModal = (art) => {
    setIsModalReal(false); // 每次點開卡片時預設從「像素版」開始
    setSelectedArt(art);
  };

  const closeArtworkModal = () => {
    setSelectedArt(null);
    setIsModalReal(false);
  };

  // 關鍵字搜尋過濾：同時比對 中文名稱 / 英文名稱 / 作者 / 創作年份
  const keyword = searchTerm.trim().toLowerCase();
  const filteredArtworks = artworksData.filter((art) => {
    if (!keyword) return true;
    const targetText = `${art.titleCN} ${art.titleEN} ${art.artist} ${art.year}`.toLowerCase();
    return targetText.includes(keyword);
  });

  // 決定要渲染哪些分類區塊
  const sectionsToRender = CATEGORIES.filter((cat) => {
    if (cat.key === "all") return false;
    if (selectedCategory !== "all" && selectedCategory !== cat.key) return false;
    return true;
  });

  const hasAnyResult = sectionsToRender.some((sec) =>
    filteredArtworks.some((art) => art.category === sec.key)
  );

  return (
    <main className="storage-main-wrapper">
      <div className="storage-container">
        {/* 頂部分類篩選列 + 即時搜尋框 */}
        <div className="storage-toolbar">
          <div className="category-tabs">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.key}
                type="button"
                className={`category-tab-btn ${selectedCategory === cat.key ? "active" : ""}`}
                onClick={() => setSelectedCategory(cat.key)}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="storage-search-box">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="搜尋作品名稱、作者或年份..."
              className="storage-search-input"
            />
            {searchTerm && (
              <button
                type="button"
                className="storage-search-clear"
                onClick={() => setSearchTerm("")}
                title="清除搜尋"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* 查無結果提示 */}
        {!hasAnyResult && (
          <div className="storage-empty-state">
            <p>庫房中找不到符合「{searchTerm}」的藏品，請嘗試其他作者、作品名稱或年份。</p>
            <button
              type="button"
              className="category-tab-btn active"
              onClick={() => {
                setSearchTerm("");
                setSelectedCategory("all");
              }}
            >
              顯示全部藏品
            </button>
          </div>
        )}

        {/* 依類別分區陳列（外層卡片保持乾淨，固定顯示像素版） */}
        {sectionsToRender.map((sec) => {
          const itemsInCategory = filteredArtworks.filter((art) => art.category === sec.key);

          if (keyword && itemsInCategory.length === 0) {
            return null;
          }

          return (
            <section className="category-section" key={sec.key}>
              <h2 className="category-title">
                {sec.label}（{itemsInCategory.length} 件）
              </h2>
              <div className="cards-grid">
                {itemsInCategory.map((art) => (
                  <div
                    className="storage-card clickable"
                    key={art.id}
                    onClick={() => openArtworkModal(art)}
                  >
                    <div className="img-box">
                      <img
                        src={art.imageSrc}
                        alt={art.titleCN}
                        className="pixel-art-img"
                      />
                    </div>

                    <div className="card-info">
                      <div className="card-title-text">
                        {art.titleCN} / {art.artist}
                      </div>
                      <p className="info-item">媒材 : {art.medium}</p>
                      <p className="info-item">尺寸 : {art.size}</p>
                      <p className="info-item">創作年份 : {art.year}</p>
                      <p className="info-item">現收藏於 : {art.location}</p>
                    </div>
                  </div>
                ))}

                {/* 未搜尋時保留最後一格「待捐贈空位」彩蛋 */}
                {!keyword && (
                  <div className="storage-card locked">
                    <div className="img-box">? ? ?</div>
                    <div className="card-info">
                      <div className="card-title-text">? ? ? / ? ? ?</div>
                      <p className="info-item">還未收購相關藏品，歡迎捐贈！</p>
                    </div>
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {/* 點開卡片後的畫作詳情彈窗 (Modal) */}
      {selectedArt && (() => {
        const modalImg =
          isModalReal && selectedArt.realImageSrc
            ? selectedArt.realImageSrc
            : selectedArt.imageSrc;

        return (
          <div className="modal modal-with-stack" onClick={closeArtworkModal}>
            {/* 加上 key 切換狀態時觸發整張卡片的抽換動畫 */}
            <div className="modal-card-wrapper" onClick={(e) => e.stopPropagation()}>
              {/* 前景主卡片（後面由 CSS ::before 疊出第二張露在右邊的白卡） */}
              <div
                key={isModalReal ? "real-card" : "pixel-card"}
                className="modal-content modal-stack-front card-swap-anim"
              >
                <button
                  type="button"
                  className="close-btn"
                  onClick={closeArtworkModal}
                >
                  &times;
                </button>
                <div className="modal-body">
                  <div className="modal-image">
                    <img
                      src={modalImg}
                      alt={isModalReal ? `${selectedArt.titleCN}（真跡）` : selectedArt.titleCN}
                      className={isModalReal ? "real-art-img" : "pixel-art-img"}
                    />
                  </div>
                  <div className="modal-details">
                    <h2>{selectedArt.titleCN}</h2>
                    <h4>{selectedArt.titleEN}</h4>
                    <ul className="info-list">
                      <li><strong>作者：</strong>{selectedArt.artist}</li>
                      <li><strong>創作時間：</strong>{selectedArt.year}</li>
                      <li><strong>媒材與尺寸：</strong>{selectedArt.medium}（{selectedArt.size}）</li>
                      <li><strong>現存地點：</strong>{selectedArt.location}</li>
                    </ul>
                    <p className="description">{selectedArt.description}</p>
                  </div>
                </div>
              </div>

              {/* 卡片外側右下角的「真跡 ⇄」圓圈切換按鈕（箭頭獨立在圓圈外圍） */}
              {selectedArt.realImageSrc && (
                <button
                  type="button"
                  className={`toggle-real-btn-outer ${isModalReal ? "is-real" : ""}`}
                  onClick={() => setIsModalReal((prev) => !prev)}
                  title={isModalReal ? "切換回像素版本" : "切換查看真跡原圖"}
                  aria-label={isModalReal ? "切換回像素版本" : "切換查看真跡原圖"}
                >
                  {/* 外圍雙彎曲交換箭頭（放大畫布，完全繞在圓圈外面不重疊） */}
                  <svg
                    className="swap-arrows-svg"
                    viewBox="0 0 100 100"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    {/* 上方往右下的外圍彎曲箭頭 */}
                    <path d="M 30 8 Q 84 8 84 44" />
                    <path d="M 76 36 L 84 46 L 92 36" />
                    {/* 下方往左上的外圍彎曲箭頭 */}
                    <path d="M 70 92 Q 16 92 16 56" />
                    <path d="M 8 64 L 16 54 L 24 64" />
                  </svg>

                  {/* 中間圓圈本體 */}
                  <span className="swap-circle-text">
                    {isModalReal ? "像素" : "真跡"}
                  </span>
                </button>
              )}
            </div>
          </div>
        );
      })()}
    </main>
  );
}