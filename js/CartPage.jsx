import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useDispatch, useSelector } from "react-redux";
import emailjs from "@emailjs/browser";
import { fetchProductsFromDB, deductStockInDB } from "./productService";
import { addToCart, updateQuantity, clearCart } from "./store";
import { EMAILJS_CONFIG } from "./config";

export default function CartPage({ onOpenAuth }) {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const user = useSelector((state) => state.auth.user);
  const cartItems = useSelector((state) => state.cart.items);
  const [isCheckingOut, setIsCheckingOut] = useState(false);

  const { data: products = [] } = useQuery({
    queryKey: ["products"],
    queryFn: fetchProductsFromDB
  });

  const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shippingFee = 70;
  const grandTotal = subtotal + shippingFee;

  const handleDirectAddOn = (product) => {
    if (!user) {
      alert("請先登入會員帳號才能加購商品！");
      onOpenAuth();
      return;
    }
    const existing = cartItems.find((i) => i.id === product.id);
    const currentQty = existing ? existing.quantity : 0;
    if (currentQty + 1 > product.stock) {
      alert(`【${product.titleCN}】已達庫存上限！`);
      return;
    }
    dispatch(addToCart({ product, quantity: 1 }));
  };

  const handleCheckout = async () => {
    if (!user) {
      alert("請先登入會員帳號才能進行結帳！");
      onOpenAuth();
      return;
    }
    if (cartItems.length === 0) return;

    setIsCheckingOut(true);
    try {
      // 1. 扣除 Firebase 雲端資料庫裡的共用庫存
      await deductStockInDB(cartItems);

      // 2. 刷新 React Query 快取，讓全站立刻看到最新減少後的庫存
      await queryClient.invalidateQueries({ queryKey: ["products"] });

      // 3. 透過 EmailJS 寄送訂單確認信給登入者的 Email
      const orderDetailsText = cartItems
        .map((i) => `${i.titleCN} x ${i.quantity} ${i.unit} = $${(i.price * i.quantity).toLocaleString()}`)
        .join("\n");

      try {
        await emailjs.send(
          EMAILJS_CONFIG.SERVICE_ID,
          EMAILJS_CONFIG.TEMPLATE_ID,
          {
            to_email: user.email,
            user_name: user.email.split("@")[0],
            order_items: orderDetailsText,
            total_price: grandTotal.toLocaleString()
          },
          EMAILJS_CONFIG.PUBLIC_KEY
        );
        alert(`結帳成功！雲端庫存已更新，訂單確認信已寄送至 ${user.email}！`);
      } catch (mailErr) {
        console.warn("EmailJS 寄信略過或設定未完成：", mailErr);
        alert("結帳成功！雲端庫存已扣除！（提醒：請確認 EmailJS 金鑰設定以啟用自動寄信）");
      }

      dispatch(clearCart());
    } catch (err) {
      alert("結帳失敗：" + err.message);
    } finally {
      setIsCheckingOut(false);
    }
  };

  return (
    <main className="cart-page-container">
      <h1 className="cart-page-title">我的購物車</h1>

      {cartItems.length > 0 ? (
        <div>
          <div className="cart-list">
            {cartItems.map((item) => {
              const latestProduct = products.find((p) => String(p.id) === String(item.id));
              const maxStock = latestProduct ? latestProduct.stock : 99;

              return (
                <div className="cart-card" key={item.id}>
                  <div className="cart-card-img">
                    <img src={item.imageSrc} alt={item.titleCN} />
                  </div>
                  <div className="cart-card-info">
                    <h3 className="cart-card-title">
                      {item.titleCN} <span className="en-title">{item.titleEN}</span>
                    </h3>
                    <div className="cart-qty-group">
                      <button
                        type="button"
                        onClick={() => dispatch(updateQuantity({ id: item.id, change: -1, maxStock }))}
                      >
                        -
                      </button>
                      <input type="text" value={item.quantity} readOnly />
                      <button
                        type="button"
                        onClick={() => dispatch(updateQuantity({ id: item.id, change: 1, maxStock }))}
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <div className="cart-card-price">
                    $ {(item.price * item.quantity).toLocaleString()}
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ textAlign: "center", marginTop: "24px" }}>
            <Link to="/shop" className="go-shop-link">再來逛逛吧 &rarr;</Link>
          </div>
        </div>
      ) : (
        <div className="empty-cart-box">
          <p className="empty-text">現在購物車空空如也 T^T</p>
          <Link to="/shop" className="go-shop-link">去逛逛吧 &rarr;</Link>
        </div>
      )}

      {/* 熱門加購區塊 */}
      <section className="add-on-section" style={{ marginTop: "40px" }}>
        <h2 className="section-title">熱門加購</h2>
        <div className="add-on-grid">
          {products.map((p) => (
            <div className="add-on-card" key={p.id}>
              <div className="add-on-card-img">
                <img src={p.imageSrc} alt={p.titleCN} />
              </div>
              <h4>
                {p.titleCN} <span className="en-title">{p.titleEN}</span>
              </h4>
              <p className="price" style={{ margin: "6px 0 10px 0", fontWeight: "bold" }}>
                $ {Number(p.price).toLocaleString()}
              </p>
              <button
                type="button"
                className="btn-direct-add"
                disabled={p.stock <= 0}
                onClick={() => handleDirectAddOn(p)}
              >
                {p.stock <= 0 ? "已售完" : "+ 加購"}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 結帳金額統計區 */}
      {cartItems.length > 0 && (
        <section className="cart-summary-section">
          <div className="summary-row">
            <span>小計</span>
            <span>${subtotal.toLocaleString()}</span>
          </div>
          <div className="summary-row">
            <span>運費</span>
            <span>${shippingFee}</span>
          </div>
          <div className="summary-divider" />
          <div className="summary-row" style={{ fontSize: "22px", fontWeight: "bold" }}>
            <span>總計</span>
            <span>${grandTotal.toLocaleString()}</span>
          </div>
          <button
            type="button"
            className="btn-checkout"
            disabled={isCheckingOut}
            onClick={handleCheckout}
          >
            {isCheckingOut ? "結帳處理中..." : "去結帳"}
          </button>
        </section>
      )}
    </main>
  );
}