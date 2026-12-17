import { collection, getDocs, doc, setDoc, runTransaction } from "firebase/firestore";
import { db } from "./config";
import { initialShopProducts } from "./museumData";

// 從 Firebase Firestore 讀取商品與即時庫存（若資料庫還是空的，自動初始化你的 3 項商品）
export async function fetchProductsFromDB() {
  try {
    const colRef = collection(db, "products");
    const snapshot = await getDocs(colRef);

    if (snapshot.empty) {
      // 第一次啟動時自動把 initialShopProducts 寫入 Firestore
      for (const item of initialShopProducts) {
        await setDoc(doc(db, "products", String(item.id)), item);
      }
      return initialShopProducts;
    }

    const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    return list.sort((a, b) => Number(a.id) - Number(b.id));
  } catch (err) {
    console.warn("尚未填入 Firebase 金鑰或離線中，暫時使用本地資料：", err);
    return initialShopProducts;
  }
}

// 結帳時使用 Transaction 原子扣除雲端共用庫存（防止多人同時購買超賣）
export async function deductStockInDB(cartItems) {
  await runTransaction(db, async (transaction) => {
    const productDocs = [];
    for (const item of cartItems) {
      const ref = doc(db, "products", String(item.id));
      const snap = await transaction.get(ref);
      if (!snap.exists()) throw new Error(`找不到商品：${item.titleCN}`);
      const currentStock = snap.data().stock;
      if (currentStock < item.quantity) {
        throw new Error(`【${item.titleCN}】庫存不足（目前僅剩 ${currentStock} ${item.unit}）！`);
      }
      productDocs.push({ ref, newStock: currentStock - item.quantity });
    }

    for (const p of productDocs) {
      transaction.update(p.ref, { stock: p.newStock });
    }
  });
}