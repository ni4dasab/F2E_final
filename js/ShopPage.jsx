import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useDispatch, useSelector } from "react-redux";
import {
  collection,
  query,
  where,
  onSnapshot,
  doc,
  setDoc,
  deleteDoc,
  serverTimestamp
} from "firebase/firestore";
import { db } from "./config";
import { fetchProductsFromDB } from "./productService";
import { addToCart } from "./store";

// 把這裡改成你自己的管理員信箱，登入後就能刪除任何不相關的留言
const ADMIN_EMAIL = "tsaiyi715@gmail.com";

// 內建符合世界觀的預設假留言（就算雲端還沒人留言，畫面也很熱鬧）
const DEFAULT_REVIEWS = {
  "1": [
    {
      id: "default-1-1",
      author: "通宵大師",
      rating: 5,
      text: "昨天考人機介面滴了兩滴，沒拿滿分就回來改一顆星。",
      isDefault: true
    },
    {
      id: "default-1-2",
      author: "羅丹本人",
      rating: 4,
      text: "已購買，小孩很愛吃。",
      isDefault: true
    }
  ],
  "2": [
    {
      id: "default-2-1",
      author: "梵谷的左耳",
      rating: 1,
      text: "收到才發現梵谷這張有右耳，差評！",
      isDefault: true
    },
    {
      id: "default-2-2",
      author: "蜜蜂",
      rating: 5,
      text: "向日葵很香，我是上面的蜜蜂我作證。",
      isDefault: true
    }
  ],
  "3": [
    {
      id: "default-3-1",
      author: "匿名訪客",
      rating: 5,
      text: "防身用品一生推，沒人敢靠近。",
      isDefault: true
    },
    {
      id: "default-3-2",
      author: "工讀生",
      rating: 3,
      text: "不是你們說要直接摳下來的嗎???",
      isDefault: true
    }
  ]
};

export default function ShopPage({ onOpenAuth }) {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const cartItems = useSelector((state) => state.cart.items);

  // 使用 React Query 管理後端商品與即時庫存
  const { data: products = [], isLoading } = useQuery({
    queryKey: ["products"],
    queryFn: fetchProductsFromDB
  });

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [buyQty, setBuyQty] = useState(1);

  // 留言區狀態
  const [fbReviews, setFbReviews] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [rating, setRating] = useState(5);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 點開商品彈窗時，即時監聽該商品的 Firebase 留言
  useEffect(() => {
    if (!selectedProduct) {
      setFbReviews([]);
      return;
    }

    const q = query(
      collection(db, "productReviews"),
      where("productId", "==", String(selectedProduct.id))
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list = snapshot.docs.map((d) => ({
        id: d.id,
        ...d.data()
      }));
      // 依照時間由新到舊排序（最新留言排最上面）
      list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setFbReviews(list);
    });

    return () => unsubscribe();
  }, [selectedProduct]);

  const openModal = (product) => {
    setSelectedProduct(product);
    setBuyQty(1);
    setCommentText("");
    setRating(5);
  };

  const handleAddToCart = () => {
    if (!selectedProduct) return;

    if (!user) {
      alert("請先登入會員帳號才能購買紀念品喔！");
      setSelectedProduct(null);
      onOpenAuth();
      return;
    }

    const existing = cartItems.find((i) => i.id === selectedProduct.id);
    const currentInCart = existing ? existing.quantity : 0;

    if (currentInCart + buyQty > selectedProduct.stock) {
      alert(
        `【${selectedProduct.titleCN}】庫存不足！目前最多只能再加入 ${
          selectedProduct.stock - currentInCart
        } ${selectedProduct.unit}。`
      );
      return;
    }

    dispatch(addToCart({ product: selectedProduct, quantity: buyQty }));
    alert(`成功將 ${buyQty} ${selectedProduct.unit}【${selectedProduct.titleCN}】加入購物車！`);
    setSelectedProduct(null);
  };

  // 送出或更新留言（同一會員每件商品限 1 則，防洗版）
  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!selectedProduct) return;

    if (!user) {
      alert("請先登入會員才能留下評論喔！");
      onOpenAuth();
      return;
    }

    const trimmed = commentText.trim();
    if (!trimmed) {
      alert("請先輸入評論內容！");
      return;
    }

    setIsSubmitting(true);
    try {
      const uid = user.uid || user.email;
      const docId = `${selectedProduct.id}_${uid}`;
      const displayName = user.displayName || (user.email ? user.email.split("@")[0] : "匿名訪客");

      await setDoc(doc(db, "productReviews", docId), {
        productId: String(selectedProduct.id),
        userId: uid,
        userEmail: user.email || "",
        author: displayName,
        rating,
        text: trimmed.slice(0, 60),
        createdAt: serverTimestamp()
      });

      setCommentText("");
    } catch (err) {
      console.error("送出留言失敗：", err);
      alert("留言送出失敗，請確認 Firestore 權限設定或稍後再試。");
    } finally {
      setIsSubmitting(false);
    }
  };

  // 刪除留言（僅限本人或管理員）
  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm("確定要刪除這則評論嗎？")) return;
    try {
      await deleteDoc(doc(db, "productReviews", reviewId));
    } catch (err) {
      console.error("刪除留言失敗：", err);
      alert("刪除失敗，請稍後再試。");
    }
  };

  const featuredProduct = products.find((p) => String(p.id) === "1");
  const allReviews = selectedProduct
    ? [...fbReviews, ...(DEFAULT_REVIEWS[String(selectedProduct.id)] || [])]
    : [];

  return (
    <main className="shop-main-container">
      {/* 1. 頂部大 Banner (沉思之水) */}
      <section className="featured-banner">
        <div className="banner-text">
          <h1><strong>沉思之水</strong></h1>
          <p className="slogan">
            無論多難的問題都能迎刃而解！<br />
            使用過的用戶87%有感！<br />
            現在特價只要
          </p>
          <p className="promo-price">$ 676767<span>元</span></p>
          {featuredProduct && (
            <button
              type="button"
              className="buy-now-btn"
              onClick={() => openModal(featuredProduct)}
            >
              現在手刀搶購 &rarr;
            </button>
          )}
        </div>
        <div className="banner-img-box">
          <img src="/images/shop item/The Thinker Water.png" alt="沉思之水" />
        </div>
      </section>

      {/* 2. 熱賣商品列表 */}
      <section className="shop-section">
        <h2 className="section-title">熱賣商品</h2>
        {isLoading ? (
          <p style={{ color: "#fff" }}>載入館內商品與庫存中...</p>
        ) : (
          <div className="product-grid">
            {products.map((p) => (
              <div
                key={p.id}
                className="product-card"
                onClick={() => openModal(p)}
              >
                {p.tag && <span className="card-tag">{p.tag}</span>}
                <div className="card-img-placeholder">
                  <img src={p.imageSrc} alt={p.titleCN} />
                </div>
                <h3>
                  {p.titleCN}<br />
                  <span className="en-title">{p.titleEN}</span>
                </h3>
                <p className="price">$ {Number(p.price).toLocaleString()}</p>
                <p className="stock-badge-sm">
                  {p.stock > 0 ? `剩餘庫存：${p.stock} ${p.unit}` : "已售完"}
                </p>
              </div>
            ))}

            {/* 灰色預告卡片 */}
            <div className="product-card disabled">
              <div className="card-img-placeholder">? ? ?</div>
              <h3>? ? ?</h3>
              <p className="desc">商品研發中！歡迎持續關注</p>
            </div>
          </div>
        )}
      </section>

      {/* 3. 紀念品詳情 Modal（含留言評論區） */}
      {selectedProduct && (
        <div className="shop-modal-overlay" onClick={() => setSelectedProduct(null)}>
          <div
            className="shop-modal-content shop-modal-with-reviews"
            onClick={(e) => e.stopPropagation()}
          >
            <button className="close-btn" onClick={() => setSelectedProduct(null)}>
              &times;
            </button>

            <div className="shop-modal-top-row">
              <div className="modal-left">
                <img src={selectedProduct.imageSrc} alt={selectedProduct.titleCN} />
              </div>
              <div className="modal-right">
                <h2>{selectedProduct.titleCN}</h2>
                <p className="subtitle">{selectedProduct.titleEN}</p>
                {selectedProduct.strikeNote && (
                  <span className="strikethrough-desc">{selectedProduct.strikeNote}</span>
                )}
                <p
                  className="description"
                  dangerouslySetInnerHTML={{ __html: selectedProduct.description }}
                />
                <p className="side-effect">副作用：{selectedProduct.sideEffect}</p>

                <div className="quantity-row">
                  <div className="quantity-control">
                    <button
                      type="button"
                      onClick={() => setBuyQty((q) => Math.max(1, q - 1))}
                    >
                      -
                    </button>
                    <input type="number" value={buyQty} readOnly />
                    <button
                      type="button"
                      onClick={() => setBuyQty((q) => Math.min(selectedProduct.stock, q + 1))}
                    >
                      +
                    </button>
                  </div>
                  <span className="stock-text">
                    現庫存只剩下 {selectedProduct.stock} {selectedProduct.unit}
                  </span>
                </div>

                <button
                  type="button"
                  className="add-to-cart-btn"
                  disabled={selectedProduct.stock <= 0}
                  onClick={handleAddToCart}
                >
                  {selectedProduct.stock <= 0 ? "已售完" : "加入購物車"}
                </button>
              </div>
            </div>

            {/* 下方留言評論區 */}
            <div className="shop-reviews-section">
              <h3 className="reviews-title">訪客評論（{allReviews.length}）</h3>

              <form className="review-form" onSubmit={handleSubmitReview}>
                <div className="review-rating-row">
                  <span>評分：</span>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      className={`star-btn ${star <= rating ? "active" : ""}`}
                      onClick={() => setRating(star)}
                    >
                      ★
                    </button>
                  ))}
                  <span className="review-limit-hint">{commentText.length}/60</span>
                </div>

                <div className="review-input-row">
                  <input
                    type="text"
                    maxLength={60}
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder={
                      user
                        ? "分享使用心得（每人限 1 則，重送將更新舊留言）"
                        : "請先登入會員才能留言"
                    }
                    className="review-input"
                  />
                  <button
                    type="submit"
                    className="review-submit-btn"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? "送出中" : "送出"}
                  </button>
                </div>
              </form>

              <div className="review-list">
                {allReviews.map((rev) => {
                  const canDelete =
                    !rev.isDefault &&
                    user &&
                    (user.uid === rev.userId ||
                      user.email === rev.userEmail ||
                      user.email === ADMIN_EMAIL);

                  return (
                    <div className="review-item" key={rev.id}>
                      <div className="review-item-header">
                        <span className="review-author">{rev.author}</span>
                        <span className="review-stars">
                          {"★".repeat(rev.rating || 5)}
                          {"☆".repeat(Math.max(0, 5 - (rev.rating || 5)))}
                        </span>
                        {canDelete && (
                          <button
                            type="button"
                            className="review-delete-btn"
                            onClick={() => handleDeleteReview(rev.id)}
                          >
                            刪除
                          </button>
                        )}
                      </div>
                      <p className="review-text">{rev.text}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}