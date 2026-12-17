import { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "./config";
import { setUser, clearUser } from "../js/store";

import Navbar from "./Navbar";
import Footer from "./Footer";
import AuthModal from "./AuthModal";
import GalleryPage from "./GalleryPage";
import StoragePage from "./StoragePage";
import ShopPage from "./ShopPage";
import CartPage from "./CartPage";

export default function App() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const cartItems = useSelector((state) => state.cart.items);

  const [hasStarted, setHasStarted] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // 監聽 Firebase 會員登入狀態變化
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        dispatch(setUser({ uid: firebaseUser.uid, email: firebaseUser.email }));
      } else {
        dispatch(clearUser());
      }
    });
    return () => unsubscribe();
  }, [dispatch]);

  const handleLogout = async () => {
    await signOut(auth);
    alert("已登出會員帳號！");
  };

  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <BrowserRouter>
      <div className="app-wrapper">
        <Navbar
          user={user}
          onOpenAuth={() => setAuthModalOpen(true)}
          onLogout={handleLogout}
          cartCount={totalCartCount}
        />

        <Routes>
          <Route
            path="/"
            element={
              <GalleryPage
                hasStarted={hasStarted}
                onStart={() => setHasStarted(true)}
              />
            }
          />
          <Route path="/storage" element={<StoragePage />} />
          <Route
            path="/shop"
            element={<ShopPage onOpenAuth={() => setAuthModalOpen(true)} />}
          />
          <Route
            path="/cart"
            element={<CartPage onOpenAuth={() => setAuthModalOpen(true)} />}
          />
        </Routes>

        <Footer />

        <AuthModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
        />
      </div>
    </BrowserRouter>
  );
}