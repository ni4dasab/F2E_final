import { useState } from "react";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from "firebase/auth";
import { auth } from "./config";
import styles from "../css/AuthModal.module.css";

export default function AuthModal({ isOpen, onClose }) {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (isRegister) {
        await createUserWithEmailAndPassword(auth, email, password);
        alert("註冊並登入成功！");
      } else {
        await signInWithEmailAndPassword(auth, email, password);
        alert("登入成功！");
      }
      onClose();
    } catch (err) {
      setError("操作失敗：" + (err.message || "請確認信箱格式與密碼（至少 6 碼）"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
        <button className="close-btn" onClick={onClose}>&times;</button>
        <h2 className={styles.title}>{isRegister ? "註冊館員 / 會員帳號" : "會員登入"}</h2>
        <p className={styles.subtitle}>登入後即可購買紀念品，並於結帳時收到 Email 確認信</p>

        <form className={styles.form} onSubmit={handleSubmit}>
          <input
            type="email"
            placeholder="請輸入您的 Email（結帳寄信使用）"
            className={styles.input}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="請輸入密碼（至少 6 位數）"
            className={styles.input}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {error && <p className={styles.errorMsg}>{error}</p>}
          <button type="submit" className={styles.submitBtn} disabled={loading}>
            {loading ? "處理中..." : isRegister ? "註冊並登入" : "登入"}
          </button>
        </form>

        <button
          type="button"
          className={styles.switchBtn}
          onClick={() => {
            setIsRegister(!isRegister);
            setError("");
          }}
        >
          {isRegister ? "已有帳號？點此登入" : "還沒有帳號？點此註冊"}
        </button>
      </div>
    </div>
  );
}