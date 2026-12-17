import { useState } from "react";
import { NavLink, Link } from "react-router-dom";

export default function Navbar({ user, onOpenAuth, onLogout, cartCount }) {
  const [menuOpen, setMenuOpen] = useState(false);

  // 依據購物車數量切換 3 種像素圖示：0 空 / 1~10 有東西 / >10 滿
  let cartIconSrc = "/images/icon/購物車(空).png";
  if (cartCount > 10) {
    cartIconSrc = "/images/icon/購物車(滿).png";
  } else if (cartCount >= 1) {
    cartIconSrc = "/images/icon/購物車(有東西).png";
  }

  return (
    <header className="navbar">
      <Link to="/" className="logo-link" onClick={() => setMenuOpen(false)}>
        <img src="/images/title.png" alt="好像素博物館" className="logo-img" />
      </Link>

      <div className="nav-right-group">
        <nav className={`nav-links ${menuOpen ? "open" : ""}`}>
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-item-link ${isActive ? "active" : ""}`}
            onClick={() => setMenuOpen(false)}
          >
            <img src="/images/icon/文藝廊道.png" alt="" className="nav-pixel-icon" />
            <span>文藝廊道</span>
          </NavLink>

          <NavLink
            to="/storage"
            className={({ isActive }) => `nav-item-link ${isActive ? "active" : ""}`}
            onClick={() => setMenuOpen(false)}
          >
            <img src="/images/icon/藏品庫房.png" alt="" className="nav-pixel-icon" />
            <span>藏品庫房</span>
          </NavLink>

          <NavLink
            to="/shop"
            className={({ isActive }) => `nav-item-link ${isActive ? "active" : ""}`}
            onClick={() => setMenuOpen(false)}
          >
            <img src="/images/icon/紀念品店.png" alt="" className="nav-pixel-icon" />
            <span>紀念品店</span>
          </NavLink>

          <NavLink
            to="/cart"
            className={({ isActive }) =>
              `nav-item-link cart-icon-wrapper ${isActive ? "active" : ""}`
            }
            onClick={() => setMenuOpen(false)}
            title="購物車"
          >
            <img src={cartIconSrc} alt="購物車" className="nav-pixel-icon cart-pixel-icon" />
            
            {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
          </NavLink>
        </nav>

        {/* 會員登入狀態（保留在漢堡按鈕旁，手機版也不隱藏） */}
        <div className="user-status-box">
          {user ? (
            <>
              <span className="user-email-tag" title={user.email}>
                {user.email.split("@")[0]}
              </span>
              <button type="button" className="btn-login" onClick={onLogout}>
                登出
              </button>
            </>
          ) : (
            <button type="button" className="btn-login" onClick={onOpenAuth}>
              登入
            </button>
          )}
        </div>

        {/* 手機版漢堡選單按鈕 */}
        <button
          type="button"
          className="hamburger-btn"
          aria-label="開啟選單"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <span style={{ color: "#fff", fontSize: "24px", lineHeight: 1 }}>
            {menuOpen ? "✕" : "☰"}
          </span>
        </button>
      </div>
    </header>
  );
}