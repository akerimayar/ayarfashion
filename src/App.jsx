import React, { useState, useMemo, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  signInWithCustomToken,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
} from 'firebase/firestore';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Receipt,
  Plus,
  Minus,
  Trash2,
  Search,
  TrendingUp,
  DollarSign,
  AlertCircle,
  Wallet,
  ArrowDownRight,
  ArrowUpRight,
  Image as ImageIcon,
  Clock,
  CalendarDays,
  CreditCard,
  Banknote,
  LayoutGrid,
  List,
  Loader2,
} from 'lucide-react';

// --- Firebase Başlatma (Sistem Tarafından Sağlanan Değişkenlerle) ---
const firebaseConfig = {
  apiKey: 'AIzaSyBwZqaWTGXLeGeeFnw7jMPDtyQ-obwA2Hk',
  authDomain: 'ayar-fashion.firebaseapp.com',
  projectId: 'ayar-fashion',
  storageBucket: 'ayar-fashion.firebasestorage.app',
  messagingSenderId: '561228126165',
  appId: '1:561228126165:web:3b94c4df7d8203f56a4f5c',
  measurementId: 'G-1VW3E6JCMH',
};
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';

export default function App() {
  // --- Temel State'ler ---
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('pos');

  // --- Veri State'leri ---
  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [cart, setCart] = useState([]);

  // --- Arayüz ve Form State'leri ---
  const [searchTerm, setSearchTerm] = useState('');
  const [newProduct, setNewProduct] = useState({
    name: '',
    price: '',
    cost: '',
    stock: '',
    category: '',
    color: '',
    size: '',
    image: '',
  });
  const [newExpense, setNewExpense] = useState({
    description: '',
    amount: '',
    category: '',
    dueDate: '',
  });
  const [paymentMethod, setPaymentMethod] = useState('Kredi Kartı');
  const [posViewMode, setPosViewMode] = useState('grid');

  // --- 1. Adım: Kullanıcı Girişi (Kimlik Doğrulama) ---
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (
          typeof __initial_auth_token !== 'undefined' &&
          __initial_auth_token
        ) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) {
        console.error('Kimlik doğrulama hatası:', error);
      }
    };
    initAuth();

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (!currentUser) setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // --- 2. Adım: Bulut Veritabanı ile Senkronizasyon ---
  useEffect(() => {
    if (!user) return;

    // Koleksiyon Yolları
    const productsRef = collection(
      db,
      'artifacts',
      appId,
      'users',
      user.uid,
      'products'
    );
    const salesRef = collection(
      db,
      'artifacts',
      appId,
      'users',
      user.uid,
      'sales'
    );
    const expensesRef = collection(
      db,
      'artifacts',
      appId,
      'users',
      user.uid,
      'expenses'
    );

    // Ürünleri Dinle
    const unsubProducts = onSnapshot(
      productsRef,
      (snapshot) => {
        const data = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        setProducts(data.sort((a, b) => b.createdAt - a.createdAt));
        setIsLoading(false); // İlk veri geldiğinde yükleme ekranını kapat
      },
      console.error
    );

    // Satışları Dinle
    const unsubSales = onSnapshot(
      salesRef,
      (snapshot) => {
        const data = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        setSales(data.sort((a, b) => b.createdAt - a.createdAt));
      },
      console.error
    );

    // Giderleri Dinle
    const unsubExpenses = onSnapshot(
      expensesRef,
      (snapshot) => {
        const data = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        setExpenses(data.sort((a, b) => b.createdAt - a.createdAt));
      },
      console.error
    );

    return () => {
      unsubProducts();
      unsubSales();
      unsubExpenses();
    };
  }, [user]);

  // --- Akıllı Kategoriler (Mevcut Veriden Çıkarılır) ---
  const dynamicProductCategories = useMemo(() => {
    const cats = new Set(['Giyim', 'Ayakkabı', 'Aksesuar', 'Çanta', 'Genel']);
    products.forEach((p) => p.category && cats.add(p.category));
    return Array.from(cats);
  }, [products]);

  const dynamicExpenseCategories = useMemo(() => {
    const cats = new Set([
      'Kira',
      'Fatura',
      'Maaş',
      'Yemek',
      'Bakım/Onarım',
      'Diğer',
    ]);
    expenses.forEach((e) => e.category && cats.add(e.category));
    return Array.from(cats);
  }, [expenses]);

  // --- POS (Satış) Fonksiyonları ---

  const addToCart = (product) => {
    const existingItem = cart.find((item) => item.product.id === product.id);
    if (existingItem) {
      if (existingItem.quantity < product.stock) {
        setCart(
          cart.map((item) =>
            item.product.id === product.id
              ? { ...item, quantity: item.quantity + 1 }
              : item
          )
        );
      } else {
        alert('Stokta yeterli ürün yok!');
      }
    } else {
      if (product.stock > 0) {
        setCart([...cart, { product, quantity: 1, price: product.price }]);
      }
    }
  };

  const updateCartQuantity = (productId, delta) => {
    setCart(
      cart.map((item) => {
        if (item.product.id === productId) {
          const newQuantity = item.quantity + delta;
          if (newQuantity > 0 && newQuantity <= item.product.stock)
            return { ...item, quantity: newQuantity };
          return item;
        }
        return item;
      })
    );
  };

  const updateCartPrice = (productId, newPrice) => {
    setCart(
      cart.map((item) => {
        if (item.product.id === productId)
          return {
            ...item,
            price: newPrice === '' ? '' : parseFloat(newPrice) || 0,
          };
        return item;
      })
    );
  };

  const removeFromCart = (productId) => {
    setCart(cart.filter((item) => item.product.id !== productId));
  };

  const cartTotal = cart.reduce(
    (total, item) => total + (parseFloat(item.price) || 0) * item.quantity,
    0
  );

  const completeSale = async () => {
    if (cart.length === 0 || !user) return;

    const newId = Date.now().toString();
    const now = new Date();

    const newSale = {
      createdAt: Date.now(),
      date: now.toLocaleDateString('tr-TR'),
      time: now.toLocaleTimeString('tr-TR', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      paymentMethod: paymentMethod,
      items: cart.map((item) => ({
        ...item,
        unitCost: item.product.cost,
        price: parseFloat(item.price) || 0,
      })),
      totalAmount: cartTotal,
    };

    try {
      // Satışı Buluta Kaydet
      await setDoc(
        doc(db, 'artifacts', appId, 'users', user.uid, 'sales', newId),
        newSale
      );

      // Stokları Bulutta Güncelle
      for (const item of cart) {
        const updatedStock = item.product.stock - item.quantity;
        await setDoc(
          doc(
            db,
            'artifacts',
            appId,
            'users',
            user.uid,
            'products',
            item.product.id
          ),
          {
            ...item.product,
            stock: updatedStock,
          },
          { merge: true }
        );
      }

      setCart([]); // Sepeti boşalt
      alert('Satış başarıyla tamamlandı ve buluta kaydedildi!');
    } catch (error) {
      console.error('Satış kaydedilemedi:', error);
      alert('Satış tamamlanırken bir hata oluştu.');
    }
  };

  // --- Envanter Fonksiyonları ---

  const handleAddProduct = async (e) => {
    e.preventDefault();
    if (
      !newProduct.name ||
      !newProduct.price ||
      !newProduct.cost ||
      !newProduct.stock ||
      !user
    )
      return;

    const newId = Date.now().toString();
    const productData = {
      createdAt: Date.now(),
      name: newProduct.name,
      price: parseFloat(newProduct.price),
      cost: parseFloat(newProduct.cost),
      stock: parseInt(newProduct.stock, 10),
      category: newProduct.category || 'Genel',
      color: newProduct.color || '-',
      size: newProduct.size || '-',
      image: newProduct.image || '',
    };

    try {
      await setDoc(
        doc(db, 'artifacts', appId, 'users', user.uid, 'products', newId),
        productData
      );
      setNewProduct({
        name: '',
        price: '',
        cost: '',
        stock: '',
        category: '',
        color: '',
        size: '',
        image: '',
      });
    } catch (error) {
      console.error('Ürün eklenemedi:', error);
    }
  };

  const deleteProduct = async (id) => {
    if (window.confirm('Bu ürünü silmek istediğinize emin misiniz?') && user) {
      try {
        await deleteDoc(
          doc(db, 'artifacts', appId, 'users', user.uid, 'products', id)
        );
      } catch (error) {
        console.error('Ürün silinemedi:', error);
      }
    }
  };

  // --- Gider Fonksiyonları ---
  const handleAddExpense = async (e) => {
    e.preventDefault();
    if (!newExpense.description || !newExpense.amount || !user) return;

    const newId = Date.now().toString();
    const expenseData = {
      createdAt: Date.now(),
      date: new Date().toLocaleDateString('tr-TR'),
      dueDate: newExpense.dueDate || '-',
      description: newExpense.description,
      amount: parseFloat(newExpense.amount),
      category: newExpense.category || 'Genel Gider',
    };

    try {
      await setDoc(
        doc(db, 'artifacts', appId, 'users', user.uid, 'expenses', newId),
        expenseData
      );
      setNewExpense({ description: '', amount: '', category: '', dueDate: '' });
    } catch (error) {
      console.error('Gider eklenemedi:', error);
    }
  };

  const deleteExpense = async (id) => {
    if (
      window.confirm('Bu gider kalemini silmek istediğinize emin misiniz?') &&
      user
    ) {
      try {
        await deleteDoc(
          doc(db, 'artifacts', appId, 'users', user.uid, 'expenses', id)
        );
      } catch (error) {
        console.error('Gider silinemedi:', error);
      }
    }
  };

  // --- İstatistikler (Dashboard) ---
  const totalRevenue = useMemo(
    () => sales.reduce((sum, sale) => sum + sale.totalAmount, 0),
    [sales]
  );
  const totalProductCost = useMemo(
    () =>
      sales.reduce(
        (sum, sale) =>
          sum +
          sale.items.reduce(
            (itemSum, item) => itemSum + item.unitCost * item.quantity,
            0
          ),
        0
      ),
    [sales]
  );
  const grossProfit = totalRevenue - totalProductCost;

  const totalExpensesAmount = useMemo(
    () => expenses.reduce((sum, exp) => sum + exp.amount, 0),
    [expenses]
  );
  const netProfit = grossProfit - totalExpensesAmount;

  const lowStockProducts = useMemo(
    () => products.filter((p) => p.stock > 0 && p.stock <= 5),
    [products]
  );
  const outOfStockProducts = useMemo(
    () => products.filter((p) => p.stock === 0),
    [products]
  );

  // --- Yükleniyor Ekranı ---
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-slate-50 text-slate-500">
        <Loader2 className="animate-spin mb-4 text-blue-500" size={48} />
        <h2 className="text-xl font-semibold">Sistem Yükleniyor...</h2>
        <p className="text-sm mt-2">Bulut veritabanına bağlanılıyor</p>
      </div>
    );
  }

  // --- Arayüz Bileşenleri ---

  const renderDashboard = () => (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-slate-800">Gösterge Paneli</h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-blue-100 text-blue-600 rounded-lg shrink-0">
            <DollarSign size={24} />
          </div>
          <div>
            <p className="text-xs md:text-sm text-slate-500 font-medium">
              Ciro (Toplam Gelir)
            </p>
            <p className="text-lg md:text-xl font-bold text-slate-800">
              {totalRevenue.toLocaleString('tr-TR')} ₺
            </p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-indigo-100 text-indigo-600 rounded-lg shrink-0">
            <TrendingUp size={24} />
          </div>
          <div>
            <p className="text-xs md:text-sm text-slate-500 font-medium">
              Brüt Kâr (Satıştan)
            </p>
            <p className="text-lg md:text-xl font-bold text-slate-800">
              {grossProfit.toLocaleString('tr-TR')} ₺
            </p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-red-100 text-red-600 rounded-lg shrink-0">
            <ArrowDownRight size={24} />
          </div>
          <div>
            <p className="text-xs md:text-sm text-slate-500 font-medium">
              İşletme Giderleri
            </p>
            <p className="text-lg md:text-xl font-bold text-slate-800">
              {totalExpensesAmount.toLocaleString('tr-TR')} ₺
            </p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm flex items-center space-x-4">
          <div
            className={`p-3 rounded-lg shrink-0 ${
              netProfit >= 0
                ? 'bg-green-100 text-green-600'
                : 'bg-orange-100 text-orange-600'
            }`}
          >
            <ArrowUpRight size={24} />
          </div>
          <div>
            <p className="text-xs md:text-sm text-slate-500 font-medium">
              Net Kâr
            </p>
            <p
              className={`text-lg md:text-xl font-bold ${
                netProfit >= 0 ? 'text-green-600' : 'text-orange-600'
              }`}
            >
              {netProfit.toLocaleString('tr-TR')} ₺
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
          <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center">
            <AlertCircle className="text-orange-500 mr-2" size={20} />
            Azalan Stoklar (Son 5)
          </h3>
          {lowStockProducts.length === 0 ? (
            <p className="text-slate-500 text-sm">
              Kritik stok seviyesinde ürün yok.
            </p>
          ) : (
            <ul className="space-y-3">
              {lowStockProducts.map((p) => (
                <li
                  key={p.id}
                  className="flex justify-between items-center text-sm border-b border-slate-50 pb-2"
                >
                  <span className="font-medium text-slate-700 truncate pr-2">
                    {p.name}
                  </span>
                  <span className="px-2 py-1 bg-orange-100 text-orange-700 rounded-full text-xs font-bold shrink-0">
                    Kalan: {p.stock}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
          <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center">
            <AlertCircle className="text-red-500 mr-2" size={20} />
            Tükenen Ürünler
          </h3>
          {outOfStockProducts.length === 0 ? (
            <p className="text-slate-500 text-sm">Tükenen ürün bulunmuyor.</p>
          ) : (
            <ul className="space-y-3">
              {outOfStockProducts.map((p) => (
                <li
                  key={p.id}
                  className="flex justify-between items-center text-sm border-b border-slate-50 pb-2"
                >
                  <span className="font-medium text-slate-700 truncate pr-2">
                    {p.name}
                  </span>
                  <span className="px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs font-bold shrink-0">
                    Tükendi
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );

  const renderPOS = () => {
    const filteredProducts = products.filter((p) =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
      <div className="flex flex-col lg:flex-row gap-6 h-full pb-20 md:pb-0">
        {/* Sol Taraf: Ürünler */}
        <div className="flex-1 flex flex-col h-full bg-white rounded-xl border border-slate-100 shadow-sm p-4 md:p-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 md:mb-6 gap-3 md:gap-4">
            <h2 className="text-xl md:text-2xl font-bold text-slate-800">
              Hızlı Satış
            </h2>
            <div className="flex items-center space-x-2 md:space-x-3 w-full sm:w-auto">
              <div className="flex bg-slate-100 p-1 rounded-lg">
                <button
                  onClick={() => setPosViewMode('grid')}
                  className={`p-1.5 rounded-md transition-colors ${
                    posViewMode === 'grid'
                      ? 'bg-white shadow-sm text-blue-600'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  <LayoutGrid size={18} />
                </button>
                <button
                  onClick={() => setPosViewMode('list')}
                  className={`p-1.5 rounded-md transition-colors ${
                    posViewMode === 'list'
                      ? 'bg-white shadow-sm text-blue-600'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  <List size={18} />
                </button>
              </div>
              <div className="relative flex-1 sm:flex-none">
                <Search
                  className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400"
                  size={18}
                />
                <input
                  type="text"
                  placeholder="Ürün ara..."
                  className="pl-10 pr-3 md:pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 w-full"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div
            className={`overflow-y-auto pr-2 pb-4 ${
              posViewMode === 'grid'
                ? 'grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-4'
                : 'flex flex-col space-y-3'
            }`}
          >
            {products.length === 0 ? (
              <div className="col-span-full flex flex-col items-center justify-center text-slate-400 p-10">
                <Package size={48} className="mb-4 opacity-20" />
                <p>Envanterde ürün yok.</p>
                <p className="text-sm">
                  Önce envanter sekmesinden ürün ekleyin.
                </p>
              </div>
            ) : (
              filteredProducts.map((product) => (
                <button
                  key={product.id}
                  onClick={() => addToCart(product)}
                  disabled={product.stock === 0}
                  className={`rounded-xl border text-left transition-all duration-200 ${
                    posViewMode === 'grid'
                      ? 'p-3 flex flex-col h-full'
                      : 'p-3 flex flex-row items-center space-x-3 md:space-x-4'
                  } ${
                    product.stock === 0
                      ? 'border-slate-100 bg-slate-50 opacity-60 cursor-not-allowed'
                      : 'border-slate-200 hover:border-blue-500 hover:shadow-md bg-white cursor-pointer'
                  }`}
                >
                  {posViewMode === 'grid' ? (
                    <>
                      <div className="h-24 md:h-28 w-full bg-slate-100 rounded-lg mb-3 overflow-hidden flex items-center justify-center shrink-0">
                        {product.image ? (
                          <img
                            src={product.image}
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ImageIcon className="text-slate-300" size={32} />
                        )}
                      </div>
                      <div className="flex justify-between items-center w-full mb-1">
                        <div className="text-[10px] md:text-xs font-medium px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md truncate max-w-[50%]">
                          {product.category}
                        </div>
                        <div className="text-[10px] md:text-xs text-slate-400 truncate">
                          {product.color !== '-' && (
                            <span>{product.color}</span>
                          )}
                          {product.color !== '-' && product.size !== '-' && (
                            <span> • </span>
                          )}
                          {product.size !== '-' && <span>{product.size}</span>}
                        </div>
                      </div>
                      <div
                        className="font-semibold text-sm md:text-base text-slate-800 mb-2 truncate w-full"
                        title={product.name}
                      >
                        {product.name}
                      </div>
                      <div className="flex justify-between items-end w-full mt-auto">
                        <span className="text-base md:text-lg font-bold text-blue-600">
                          {product.price} ₺
                        </span>
                        <span
                          className={`text-[10px] md:text-xs px-2 py-1 rounded-full ${
                            product.stock > 5
                              ? 'bg-green-100 text-green-700'
                              : product.stock > 0
                              ? 'bg-orange-100 text-orange-700'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {product.stock === 0
                            ? 'Tükendi'
                            : `Stok: ${product.stock}`}
                        </span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="h-14 w-14 md:h-16 md:w-16 bg-slate-100 rounded-lg overflow-hidden shrink-0 flex items-center justify-center">
                        {product.image ? (
                          <img
                            src={product.image}
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ImageIcon className="text-slate-300" size={20} />
                        )}
                      </div>
                      <div className="flex-1 overflow-hidden pr-2">
                        <div
                          className="font-semibold text-sm md:text-base text-slate-800 truncate"
                          title={product.name}
                        >
                          {product.name}
                        </div>
                        <div className="flex items-center space-x-2 mt-1 hidden sm:flex">
                          <span className="text-[10px] md:text-xs font-medium px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md">
                            {product.category}
                          </span>
                          <div className="text-[10px] md:text-xs text-slate-400">
                            {product.color !== '-' && (
                              <span>{product.color}</span>
                            )}
                            {product.color !== '-' && product.size !== '-' && (
                              <span> • </span>
                            )}
                            {product.size !== '-' && (
                              <span>{product.size}</span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col items-end shrink-0">
                        <span className="text-base md:text-lg font-bold text-blue-600">
                          {product.price} ₺
                        </span>
                        <span
                          className={`text-[10px] md:text-xs px-2 py-1 rounded-full mt-1 ${
                            product.stock > 5
                              ? 'bg-green-100 text-green-700'
                              : product.stock > 0
                              ? 'bg-orange-100 text-orange-700'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {product.stock === 0
                            ? 'Tükendi'
                            : `Stok: ${product.stock}`}
                        </span>
                      </div>
                    </>
                  )}
                </button>
              ))
            )}
          </div>
        </div>

        {/* Sağ Taraf: Sepet (Mobilde aşağıya akar) */}
        <div className="w-full lg:w-96 bg-slate-50 rounded-xl border border-slate-200 shadow-sm flex flex-col shrink-0 lg:h-full">
          <div className="p-4 border-b border-slate-200 bg-white rounded-t-xl">
            <h3 className="text-lg font-bold text-slate-800 flex items-center">
              <ShoppingCart className="mr-2" size={20} />
              Mevcut Sepet ({cart.length})
            </h3>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[250px] lg:min-h-0">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400">
                <ShoppingCart size={48} className="mb-4 opacity-20" />
                <p>Sepetiniz şu an boş.</p>
                <p className="text-sm">Ürünlere tıklayarak ekleyin.</p>
              </div>
            ) : (
              cart.map((item) => (
                <div
                  key={item.product.id}
                  className="bg-white p-3 rounded-lg border border-slate-100 shadow-sm flex justify-between items-center"
                >
                  <div className="flex-1 pr-2 overflow-hidden">
                    <p className="font-semibold text-slate-800 text-sm truncate">
                      {item.product.name}
                    </p>
                    <div className="flex items-center space-x-1 mt-1">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.price}
                        onChange={(e) =>
                          updateCartPrice(item.product.id, e.target.value)
                        }
                        className="w-16 sm:w-20 p-1 text-xs sm:text-sm border border-slate-300 rounded focus:ring-1 focus:ring-blue-500 outline-none font-medium text-blue-600 bg-blue-50/50"
                      />
                      <span className="text-blue-600 font-medium text-sm">
                        ₺
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center space-x-1 sm:space-x-2 shrink-0">
                    <button
                      onClick={() => updateCartQuantity(item.product.id, -1)}
                      className="p-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600"
                    >
                      <Minus size={14} />
                    </button>
                    <span className="w-5 text-center text-sm font-semibold">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => updateCartQuantity(item.product.id, 1)}
                      className="p-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600"
                    >
                      <Plus size={14} />
                    </button>
                    <button
                      onClick={() => removeFromCart(item.product.id)}
                      className="p-1.5 rounded-md bg-red-50 hover:bg-red-100 text-red-500 ml-1 sm:ml-2"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="p-4 bg-white border-t border-slate-200 rounded-b-xl">
            <div className="flex gap-2 mb-4">
              <button
                onClick={() => setPaymentMethod('Nakit')}
                className={`flex-1 py-2 text-sm md:text-base rounded-lg flex items-center justify-center border transition-colors ${
                  paymentMethod === 'Nakit'
                    ? 'bg-green-50 border-green-500 text-green-700 font-semibold'
                    : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                }`}
              >
                <Banknote size={16} className="mr-1 md:mr-2" /> Nakit
              </button>
              <button
                onClick={() => setPaymentMethod('Kredi Kartı')}
                className={`flex-1 py-2 text-sm md:text-base rounded-lg flex items-center justify-center border transition-colors ${
                  paymentMethod === 'Kredi Kartı'
                    ? 'bg-blue-50 border-blue-500 text-blue-700 font-semibold'
                    : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                }`}
              >
                <CreditCard size={16} className="mr-1 md:mr-2" /> Kart
              </button>
            </div>
            <div className="flex justify-between items-center mb-4">
              <span className="text-slate-500 font-medium">Toplam Tutar:</span>
              <span className="text-2xl font-bold text-slate-800">
                {cartTotal.toLocaleString('tr-TR')} ₺
              </span>
            </div>
            <button
              onClick={completeSale}
              disabled={cart.length === 0}
              className={`w-full py-3 rounded-lg font-bold text-white transition-colors ${
                cart.length === 0
                  ? 'bg-slate-300 cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-700 shadow-md'
              }`}
            >
              Satışı Tamamla
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderInventory = () => (
    <div className="space-y-6 pb-20 md:pb-0">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-800">Envanter</h2>
      </div>

      <div className="bg-white p-4 md:p-6 rounded-xl border border-slate-100 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-800 mb-4 border-b border-slate-100 pb-2">
          Yeni Ürün Ekle
        </h3>
        <form
          onSubmit={handleAddProduct}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end"
        >
          <div className="sm:col-span-2">
            <label className="block text-xs md:text-sm font-medium text-slate-700 mb-1">
              Ürün Adı *
            </label>
            <input
              type="text"
              required
              value={newProduct.name}
              onChange={(e) =>
                setNewProduct({ ...newProduct, name: e.target.value })
              }
              className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm"
              placeholder="Örn: Mavi Gömlek"
            />
          </div>
          <div>
            <label className="block text-xs md:text-sm font-medium text-slate-700 mb-1">
              Maliyet (₺) *
            </label>
            <input
              type="number"
              required
              min="0"
              step="0.01"
              value={newProduct.cost}
              onChange={(e) =>
                setNewProduct({ ...newProduct, cost: e.target.value })
              }
              className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm"
              placeholder="0.00"
            />
          </div>
          <div>
            <label className="block text-xs md:text-sm font-medium text-slate-700 mb-1">
              Satış (₺) *
            </label>
            <input
              type="number"
              required
              min="0"
              step="0.01"
              value={newProduct.price}
              onChange={(e) =>
                setNewProduct({ ...newProduct, price: e.target.value })
              }
              className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm"
              placeholder="0.00"
            />
          </div>
          <div>
            <label className="block text-xs md:text-sm font-medium text-slate-700 mb-1">
              Stok *
            </label>
            <input
              type="number"
              required
              min="0"
              value={newProduct.stock}
              onChange={(e) =>
                setNewProduct({ ...newProduct, stock: e.target.value })
              }
              className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm"
              placeholder="Adet"
            />
          </div>
          <div>
            <label className="block text-xs md:text-sm font-medium text-slate-700 mb-1">
              Kategori
            </label>
            <input
              type="text"
              list="product-categories"
              value={newProduct.category}
              onChange={(e) =>
                setNewProduct({ ...newProduct, category: e.target.value })
              }
              className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm"
              placeholder="Seç/Yaz"
            />
            <datalist id="product-categories">
              {dynamicProductCategories.map((cat) => (
                <option key={cat} value={cat} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="block text-xs md:text-sm font-medium text-slate-700 mb-1">
              Renk
            </label>
            <input
              type="text"
              value={newProduct.color}
              onChange={(e) =>
                setNewProduct({ ...newProduct, color: e.target.value })
              }
              className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm"
              placeholder="Örn: Siyah"
            />
          </div>
          <div>
            <label className="block text-xs md:text-sm font-medium text-slate-700 mb-1">
              Beden/Ölçü
            </label>
            <input
              type="text"
              value={newProduct.size}
              onChange={(e) =>
                setNewProduct({ ...newProduct, size: e.target.value })
              }
              className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm"
              placeholder="Örn: M, 42"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block text-xs md:text-sm font-medium text-slate-700 mb-1">
              Görsel URL
            </label>
            <input
              type="text"
              value={newProduct.image}
              onChange={(e) =>
                setNewProduct({ ...newProduct, image: e.target.value })
              }
              className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm"
              placeholder="https://..."
            />
          </div>
          <button
            type="submit"
            className="bg-green-600 hover:bg-green-700 text-white font-medium py-2 px-4 rounded-lg transition-colors flex items-center justify-center h-[42px] w-full sm:col-span-2 lg:col-span-1 mt-2 lg:mt-0"
          >
            <Plus size={18} className="mr-1" /> Ürün Ekle
          </button>
        </form>
      </div>

      <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="p-3 md:p-4 text-xs md:text-sm font-semibold text-slate-600">
                  Görsel
                </th>
                <th className="p-3 md:p-4 text-xs md:text-sm font-semibold text-slate-600">
                  Ürün Adı
                </th>
                <th className="p-3 md:p-4 text-xs md:text-sm font-semibold text-slate-600">
                  Renk/Beden
                </th>
                <th className="p-3 md:p-4 text-xs md:text-sm font-semibold text-slate-600">
                  Kategori
                </th>
                <th className="p-3 md:p-4 text-xs md:text-sm font-semibold text-slate-600">
                  Fiyat
                </th>
                <th className="p-3 md:p-4 text-xs md:text-sm font-semibold text-slate-600">
                  Stok
                </th>
                <th className="p-3 md:p-4 text-xs md:text-sm font-semibold text-slate-600 text-right">
                  İşlem
                </th>
              </tr>
            </thead>
            <tbody>
              {products.length === 0 ? (
                <tr>
                  <td colSpan="7" className="p-8 text-center text-slate-500">
                    Henüz hiç ürün eklenmemiş.
                  </td>
                </tr>
              ) : (
                products.map((product) => (
                  <tr
                    key={product.id}
                    className="border-b border-slate-100 hover:bg-slate-50"
                  >
                    <td className="p-2 md:p-4">
                      <div className="w-8 h-8 md:w-10 md:h-10 rounded bg-slate-100 flex items-center justify-center overflow-hidden border border-slate-200">
                        {product.image ? (
                          <img
                            src={product.image}
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ImageIcon size={16} className="text-slate-400" />
                        )}
                      </div>
                    </td>
                    <td className="p-3 md:p-4 font-medium text-slate-800 text-sm">
                      {product.name}
                    </td>
                    <td className="p-3 md:p-4 text-xs md:text-sm text-slate-600">
                      {product.color !== '-' && product.color}
                      {product.color !== '-' && product.size !== '-' && ' / '}
                      {product.size !== '-' && product.size}
                    </td>
                    <td className="p-3 md:p-4 text-xs md:text-sm text-slate-600">
                      {product.category}
                    </td>
                    <td className="p-3 md:p-4 font-semibold text-blue-600 text-sm">
                      {product.price.toLocaleString('tr-TR')} ₺
                    </td>
                    <td className="p-3 md:p-4">
                      <span
                        className={`px-2 py-1 rounded-full text-[10px] md:text-xs font-bold ${
                          product.stock > 10
                            ? 'bg-green-100 text-green-700'
                            : product.stock > 0
                            ? 'bg-orange-100 text-orange-700'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {product.stock}
                      </span>
                    </td>
                    <td className="p-3 md:p-4 text-right">
                      <button
                        onClick={() => deleteProduct(product.id)}
                        className="text-red-500 p-1.5 md:p-2 bg-red-50 rounded hover:bg-red-100 transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderSalesHistory = () => (
    <div className="space-y-6 pb-20 md:pb-0">
      <h2 className="text-2xl font-bold text-slate-800">Geçmiş Satışlar</h2>

      <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[650px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="p-4 text-sm font-semibold text-slate-600">
                  Tarih
                </th>
                <th className="p-4 text-sm font-semibold text-slate-600">
                  Ödeme
                </th>
                <th className="p-4 text-sm font-semibold text-slate-600">
                  Satılan Ürünler
                </th>
                <th className="p-4 text-sm font-semibold text-slate-600 text-right">
                  Toplam
                </th>
              </tr>
            </thead>
            <tbody>
              {sales.length === 0 ? (
                <tr>
                  <td colSpan="4" className="p-8 text-center text-slate-500">
                    Satış bulunamadı.
                  </td>
                </tr>
              ) : (
                sales.map((sale) => (
                  <tr
                    key={sale.id}
                    className="border-b border-slate-100 hover:bg-slate-50"
                  >
                    <td className="p-4 text-sm text-slate-600">
                      <div className="font-medium text-slate-800">
                        {sale.date}
                      </div>
                      <div className="text-xs text-slate-400 mt-1">
                        {sale.time}
                      </div>
                    </td>
                    <td className="p-4 text-xs font-medium">
                      {sale.paymentMethod === 'Nakit' ? (
                        <span className="flex items-center text-green-600 bg-green-50 px-2 py-1 rounded-md w-max">
                          <Banknote size={14} className="mr-1" /> Nakit
                        </span>
                      ) : (
                        <span className="flex items-center text-blue-600 bg-blue-50 px-2 py-1 rounded-md w-max">
                          <CreditCard size={14} className="mr-1" /> K. Kartı
                        </span>
                      )}
                    </td>
                    <td className="p-4">
                      <ul className="text-xs md:text-sm text-slate-700">
                        {sale.items.map((item, idx) => (
                          <li key={idx} className="mb-1">
                            • {item.quantity}x {item.product.name}{' '}
                            <span className="text-slate-400">
                              ({item.price}₺)
                            </span>
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td className="p-4 font-bold text-slate-800 text-right">
                      {sale.totalAmount.toLocaleString('tr-TR')} ₺
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderExpenses = () => (
    <div className="space-y-6 pb-20 md:pb-0">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-800">Giderler</h2>
      </div>

      <div className="bg-white p-4 md:p-6 rounded-xl border border-slate-100 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-800 mb-4 border-b border-slate-100 pb-2">
          Yeni Gider
        </h3>
        <form
          onSubmit={handleAddExpense}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end"
        >
          <div className="sm:col-span-2">
            <label className="block text-xs md:text-sm font-medium text-slate-700 mb-1">
              Açıklama *
            </label>
            <input
              type="text"
              required
              value={newExpense.description}
              onChange={(e) =>
                setNewExpense({ ...newExpense, description: e.target.value })
              }
              className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm"
              placeholder="Örn: Fatura"
            />
          </div>
          <div>
            <label className="block text-xs md:text-sm font-medium text-slate-700 mb-1">
              Tutar (₺) *
            </label>
            <input
              type="number"
              required
              min="0"
              step="0.01"
              value={newExpense.amount}
              onChange={(e) =>
                setNewExpense({ ...newExpense, amount: e.target.value })
              }
              className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm"
              placeholder="0.00"
            />
          </div>
          <div>
            <label className="block text-xs md:text-sm font-medium text-slate-700 mb-1">
              Kategori
            </label>
            <input
              type="text"
              list="expense-categories"
              value={newExpense.category}
              onChange={(e) =>
                setNewExpense({ ...newExpense, category: e.target.value })
              }
              className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm"
              placeholder="Seç/Yaz"
            />
            <datalist id="expense-categories">
              {dynamicExpenseCategories.map((cat) => (
                <option key={cat} value={cat} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="block text-xs md:text-sm font-medium text-slate-700 mb-1">
              Son Ödeme
            </label>
            <input
              type="date"
              value={newExpense.dueDate}
              onChange={(e) =>
                setNewExpense({ ...newExpense, dueDate: e.target.value })
              }
              className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm"
            />
          </div>
          <button
            type="submit"
            className="bg-red-500 hover:bg-red-600 text-white font-medium py-2 px-4 rounded-lg transition-colors flex items-center justify-center lg:col-span-5 h-[42px] w-full mt-2 lg:mt-0"
          >
            <Plus size={18} className="mr-1" /> Gider Ekle
          </button>
        </form>
      </div>

      <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[550px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="p-4 text-sm font-semibold text-slate-600">
                  Tarih
                </th>
                <th className="p-4 text-sm font-semibold text-slate-600">
                  Açıklama
                </th>
                <th className="p-4 text-sm font-semibold text-slate-600">
                  Son Ödeme
                </th>
                <th className="p-4 text-sm font-semibold text-slate-600">
                  Tutar
                </th>
                <th className="p-4 text-sm font-semibold text-slate-600 text-right">
                  Sil
                </th>
              </tr>
            </thead>
            <tbody>
              {expenses.length === 0 ? (
                <tr>
                  <td colSpan="5" className="p-8 text-center text-slate-500">
                    Kayıtlı gider yok.
                  </td>
                </tr>
              ) : (
                expenses.map((expense) => (
                  <tr
                    key={expense.id}
                    className="border-b border-slate-100 hover:bg-slate-50"
                  >
                    <td className="p-4 text-sm text-slate-500">
                      {expense.date}
                    </td>
                    <td className="p-4 text-sm">
                      <div className="font-medium text-slate-800">
                        {expense.description}
                      </div>
                      <div className="text-xs text-slate-500 mt-1">
                        {expense.category}
                      </div>
                    </td>
                    <td className="p-4 text-sm font-medium text-orange-600">
                      {expense.dueDate !== '-'
                        ? new Date(expense.dueDate).toLocaleDateString('tr-TR')
                        : '-'}
                    </td>
                    <td className="p-4 font-semibold text-red-600">
                      {expense.amount.toLocaleString('tr-TR')} ₺
                    </td>
                    <td className="p-4 text-right">
                      <button
                        onClick={() => deleteExpense(expense.id)}
                        className="text-red-500 p-2 bg-red-50 rounded hover:bg-red-100"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col md:flex-row h-screen bg-slate-100 font-sans">
      {/* Masaüstü Sol Menü (Mobil cihazlarda gizlenir) */}
      <div className="hidden md:flex w-64 bg-slate-900 text-slate-300 flex-col shadow-xl z-10 shrink-0">
        <div className="p-6 border-b border-slate-800 flex items-center space-x-3">
          <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center text-white font-bold">
            M
          </div>
          <h1 className="text-xl font-bold text-white tracking-wide">
            Mağaza POS
          </h1>
        </div>

        <nav className="flex-1 py-6 space-y-2 px-4">
          <button
            onClick={() => setActiveTab('pos')}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-colors ${
              activeTab === 'pos'
                ? 'bg-blue-600 text-white shadow-md'
                : 'hover:bg-slate-800 hover:text-white'
            }`}
          >
            <ShoppingCart size={20} />{' '}
            <span className="font-medium">Satış Ekranı</span>
          </button>
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-colors ${
              activeTab === 'dashboard'
                ? 'bg-blue-600 text-white shadow-md'
                : 'hover:bg-slate-800 hover:text-white'
            }`}
          >
            <LayoutDashboard size={20} />{' '}
            <span className="font-medium">Gösterge Paneli</span>
          </button>
          <button
            onClick={() => setActiveTab('inventory')}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-colors ${
              activeTab === 'inventory'
                ? 'bg-blue-600 text-white shadow-md'
                : 'hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Package size={20} /> <span className="font-medium">Envanter</span>
          </button>
          <button
            onClick={() => setActiveTab('expenses')}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-colors ${
              activeTab === 'expenses'
                ? 'bg-blue-600 text-white shadow-md'
                : 'hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Wallet size={20} /> <span className="font-medium">Giderler</span>
          </button>
          <button
            onClick={() => setActiveTab('salesHistory')}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-colors ${
              activeTab === 'salesHistory'
                ? 'bg-blue-600 text-white shadow-md'
                : 'hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Receipt size={20} />{' '}
            <span className="font-medium">Geçmiş Satışlar</span>
          </button>
        </nav>
      </div>

      {/* Ana İçerik Alanı */}
      <div className="flex-1 overflow-auto bg-slate-50 p-4 md:p-8">
        <div className="max-w-7xl mx-auto h-full">
          {activeTab === 'dashboard' && renderDashboard()}
          {activeTab === 'pos' && renderPOS()}
          {activeTab === 'inventory' && renderInventory()}
          {activeTab === 'expenses' && renderExpenses()}
          {activeTab === 'salesHistory' && renderSalesHistory()}
        </div>
      </div>

      {/* Mobil Alt Menü (Masaüstü cihazlarda gizlenir) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 flex justify-around items-center z-50 pb-safe shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
        <button
          onClick={() => setActiveTab('pos')}
          className={`flex flex-col items-center py-3 px-2 w-full ${
            activeTab === 'pos' ? 'text-blue-600' : 'text-slate-500'
          }`}
        >
          <ShoppingCart
            size={22}
            className={activeTab === 'pos' ? 'fill-blue-100' : ''}
          />
          <span className="text-[10px] mt-1 font-medium">Satış</span>
        </button>
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`flex flex-col items-center py-3 px-2 w-full ${
            activeTab === 'dashboard' ? 'text-blue-600' : 'text-slate-500'
          }`}
        >
          <LayoutDashboard
            size={22}
            className={activeTab === 'dashboard' ? 'fill-blue-100' : ''}
          />
          <span className="text-[10px] mt-1 font-medium">Panel</span>
        </button>
        <button
          onClick={() => setActiveTab('inventory')}
          className={`flex flex-col items-center py-3 px-2 w-full ${
            activeTab === 'inventory' ? 'text-blue-600' : 'text-slate-500'
          }`}
        >
          <Package
            size={22}
            className={activeTab === 'inventory' ? 'fill-blue-100' : ''}
          />
          <span className="text-[10px] mt-1 font-medium">Stok</span>
        </button>
        <button
          onClick={() => setActiveTab('expenses')}
          className={`flex flex-col items-center py-3 px-2 w-full ${
            activeTab === 'expenses' ? 'text-blue-600' : 'text-slate-500'
          }`}
        >
          <Wallet
            size={22}
            className={activeTab === 'expenses' ? 'fill-blue-100' : ''}
          />
          <span className="text-[10px] mt-1 font-medium">Gider</span>
        </button>
        <button
          onClick={() => setActiveTab('salesHistory')}
          className={`flex flex-col items-center py-3 px-2 w-full ${
            activeTab === 'salesHistory' ? 'text-blue-600' : 'text-slate-500'
          }`}
        >
          <Receipt
            size={22}
            className={activeTab === 'salesHistory' ? 'fill-blue-100' : ''}
          />
          <span className="text-[10px] mt-1 font-medium">Geçmiş</span>
        </button>
      </div>
    </div>
  );
}
