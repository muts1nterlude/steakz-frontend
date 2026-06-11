import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import Alert from '../components/Alert';
import LoadingSpinner from '../components/LoadingSpinner';
import type { CartItem, OrderCheckoutState, RestaurantBranch, StorefrontMenuItem } from '../types';

const CART_KEY = 'STEAKZ_PUBLIC_CART';

const FALLBACK_BRANCHES: RestaurantBranch[] = [
  { id: 'branch-1', name: 'London HQ',   city: 'London',      address: 'Canary Wharf Corporate Centre', location: 'Canary Wharf Corporate Centre' },
  { id: 'branch-2', name: 'Mayfair',     city: 'Mayfair',     address: 'Mount Street',            location: 'Mount Street' },
  { id: 'branch-3', name: 'Manchester',  city: 'Manchester',  address: 'Spinningfields',              location: 'Spinningfields' },
  { id: 'branch-4', name: 'Birmingham',        city: 'Birmingham',        address: 'Bullring', location: 'Birmingham City Centre' },
];

const FALLBACK_MENU: StorefrontMenuItem[] = [
  { id: 'f-s1', name: 'Bone Marrow Royale', description: 'Roasted bone marrow with toasted brioche, herb salsa verde and sea salt flakes.', price: 12.50, branchId: null, isAvailable: true, category: 'STARTER', imageUrl: 'https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?auto=format&fit=crop&w=600&q=80' },
  { id: 'f-s2', name: 'Seared Scallops', description: 'Hand-dived scallops, cauliflower purée, crispy pancetta and micro herbs.', price: 15.00, branchId: null, isAvailable: true, category: 'STARTER', imageUrl: 'https://images.unsplash.com/photo-1532639193859-bbf21adc57cf?auto=format&fit=crop&w=600&q=80' },
  { id: 'f-s3', name: 'Beef Carpaccio', description: 'Thinly sliced wagyu beef, shaved parmesan, capers and truffle oil.', price: 14.00, branchId: null, isAvailable: true, category: 'STARTER', imageUrl: 'https://images.unsplash.com/photo-1623595110708-76b2afad3d76?auto=format&fit=crop&w=600&q=80' },
  { id: 'f-s4', name: 'Crispy Calamari', description: 'Lightly dusted calamari rings with house-made aioli and lemon wedge.', price: 9.50, branchId: null, isAvailable: true, category: 'STARTER', imageUrl: 'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=600&q=80' },
  { id: 'f-s5', name: 'French Onion Soup', description: 'Classic slow-cooked onion broth, Gruyère crouton and fresh thyme.', price: 8.50, branchId: null, isAvailable: true, category: 'STARTER', imageUrl: 'https://images.unsplash.com/photo-1583032015879-e50d22792c90?auto=format&fit=crop&w=600&q=80' },
  { id: 'f-m1', name: 'Signature Dry-Aged Tomahawk', description: '45-day dry-aged prime rib tomahawk, smoked bone marrow butter and chimichurri. Serves 2.', price: 95.00, branchId: null, isAvailable: true, category: 'MAIN', imageUrl: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80' },
  { id: 'f-m2', name: 'Wagyu Ribeye (300g)', description: 'A4 Wagyu ribeye, truffle compound butter, Maldon sea salt.', price: 65.00, branchId: null, isAvailable: true, category: 'MAIN', imageUrl: 'https://images.unsplash.com/photo-1546241072-48010ad28cfe?auto=format&fit=crop&w=600&q=80' },
  { id: 'f-m3', name: 'Wood-Fired Ribeye (400g)', description: 'Center-cut ribeye cooked over live coals with roasted heritage garlic and rosemary.', price: 34.00, branchId: null, isAvailable: true, category: 'MAIN', imageUrl: 'https://images.unsplash.com/photo-1600891964599-f61ba0e24092?auto=format&fit=crop&w=600&q=80' },
  { id: 'f-m4', name: 'Fillet Medallion (250g)', description: 'Tender center-cut beef fillet, cognac peppercorn sauce, served on buttered spätzle.', price: 32.00, branchId: null, isAvailable: true, category: 'MAIN', imageUrl: 'https://images.unsplash.com/photo-1558030006-450675393462?auto=format&fit=crop&w=600&q=80' },
  { id: 'f-m5', name: 'T-Bone (600g)', description: 'Grain-fed T-bone, café de Paris butter and crispy onion rings.', price: 38.00, branchId: null, isAvailable: true, category: 'MAIN', imageUrl: 'https://images.unsplash.com/photo-1621251912644-3bc106f36611?auto=format&fit=crop&w=600&q=80' },
  { id: 'f-m6', name: 'New York Striploin (350g)', description: 'USDA choice striploin with house steak sauce and roasted garlic.', price: 28.00, branchId: null, isAvailable: true, category: 'MAIN', imageUrl: 'https://images.unsplash.com/photo-1603360946369-dc9bb6258143?auto=format&fit=crop&w=600&q=80' },
  { id: 'f-m7', name: 'Picanha (300g)', description: 'Brazilian-style picanha with chimichurri, roasted peppers and farofa.', price: 24.00, branchId: null, isAvailable: true, category: 'MAIN', imageUrl: 'https://images.unsplash.com/photo-1611712142469-e3e02029671d?auto=format&fit=crop&w=600&q=80' },
  { id: 'f-m8', name: 'Surf & Turf', description: '200g fillet medallion and tiger prawns, lemon beurre blanc.', price: 42.00, branchId: null, isAvailable: true, category: 'MAIN', imageUrl: 'https://images.unsplash.com/photo-1514516369414-781446b21100?auto=format&fit=crop&w=600&q=80' },
  { id: 'f-m9', name: 'Lamb Rack', description: 'Herb-crusted lamb rack, minted pea purée, port jus.', price: 35.00, branchId: null, isAvailable: true, category: 'MAIN', imageUrl: 'https://images.unsplash.com/photo-1602847170230-29df44a396d2?auto=format&fit=crop&w=600&q=80' },
  { id: 'f-d1', name: 'Truffle Parmesan Fries', description: 'Hand-cut fries, shaved parmesan, black truffle oil and fresh chives.', price: 8.50, branchId: null, isAvailable: true, category: 'SIDE', imageUrl: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=600&q=80' },
  { id: 'f-d2', name: 'Creamy Mashed Potato', description: 'Smooth Parisian-style potato mash with cultured butter and sea salt.', price: 6.50, branchId: null, isAvailable: true, category: 'SIDE', imageUrl: 'https://images.unsplash.com/photo-1608039755401-742074f0548d?auto=format&fit=crop&w=600&q=80' },
  { id: 'f-d3', name: 'Garlic Butter Mushrooms', description: 'Mixed wild mushrooms sautéed in garlic, thyme and brown butter.', price: 7.00, branchId: null, isAvailable: true, category: 'SIDE', imageUrl: 'https://images.unsplash.com/photo-1544434274-a02d847990be?auto=format&fit=crop&w=600&q=80' },
  { id: 'f-d4', name: 'Charred Broccolini', description: 'Tenderstem broccolini, chilli, lemon zest and toasted almonds.', price: 6.50, branchId: null, isAvailable: true, category: 'SIDE', imageUrl: 'https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?auto=format&fit=crop&w=600&q=80' },
  { id: 'f-d5', name: 'Mac & Cheese Croquettes', description: 'Crispy cheese-filled croquettes with smoked paprika aioli.', price: 8.00, branchId: null, isAvailable: true, category: 'SIDE', imageUrl: 'https://images.unsplash.com/photo-1541529086526-db283c563270?auto=format&fit=crop&w=600&q=80' },
  { id: 'f-d6', name: 'Creamed Spinach', description: 'Wilted baby spinach in béchamel with nutmeg and gruyère.', price: 6.50, branchId: null, isAvailable: true, category: 'SIDE', imageUrl: 'https://images.unsplash.com/photo-1618414465717-30230691f1a5?auto=format&fit=crop&w=600&q=80' },
  { id: 'f-s1-sauce', name: 'Peppercorn Sauce', description: 'Classic brandy peppercorn cream sauce.', price: 3.50, branchId: null, isAvailable: true, category: 'SAUCE', imageUrl: 'https://images.unsplash.com/photo-1470124182917-cc6e71b22ecc?auto=format&fit=crop&w=600&q=80' },
  { id: 'f-s2-sauce', name: 'Béarnaise Sauce', description: 'Traditional tarragon béarnaise.', price: 3.50, branchId: null, isAvailable: true, category: 'SAUCE', imageUrl: 'https://images.unsplash.com/photo-1622322062534-118c86927375?auto=format&fit=crop&w=600&q=80' },
  { id: 'f-s3-sauce', name: 'Red Wine Jus', description: 'Slow-reduced Merlot and bone marrow jus.', price: 3.50, branchId: null, isAvailable: true, category: 'SAUCE', imageUrl: 'https://images.unsplash.com/photo-1607532941433-304659e8198a?auto=format&fit=crop&w=600&q=80' },
  { id: 'f-s4-sauce', name: 'Chimichurri', description: 'Fresh parsley, garlic, red wine vinegar and chilli.', price: 3.00, branchId: null, isAvailable: true, category: 'SAUCE', imageUrl: 'https://images.unsplash.com/photo-1559113513-d5e09c78b9dd?auto=format&fit=crop&w=600&q=80' },
  { id: 'f-e1', name: 'Chocolate Fondant', description: 'Warm dark chocolate lava cake, vanilla bean ice cream, gold leaf.', price: 9.50, branchId: null, isAvailable: true, category: 'DESSERT', imageUrl: 'https://images.unsplash.com/photo-1617343253967-1856b7116bc6?auto=format&fit=crop&w=600&q=80' },
  { id: 'f-e2', name: 'New York Cheesecake', description: 'Baked cheesecake on a graham cracker base, berry compote.', price: 9.50, branchId: null, isAvailable: true, category: 'DESSERT', imageUrl: 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=600&q=80' },
  { id: 'f-e3', name: 'Crème Brûlée', description: 'Classic vanilla custard with caramelised sugar crust.', price: 8.00, branchId: null, isAvailable: true, category: 'DESSERT', imageUrl: 'https://images.unsplash.com/photo-1528416010300-94632f790409?auto=format&fit=crop&w=600&q=80' },
  { id: 'f-e4', name: 'Sticky Toffee Pudding', description: 'Warm date pudding, butterscotch sauce and clotted cream.', price: 9.50, branchId: null, isAvailable: true, category: 'DESSERT', imageUrl: 'https://images.unsplash.com/photo-1514517604298-cf80e0fb7f1e?auto=format&fit=crop&w=600&q=80' },
  { id: 'f-r1', name: 'House Red Wine', description: 'Premium Merlot — deep ruby, plum and dark cherry notes.', price: 9.50, branchId: null, isAvailable: true, category: 'DRINK', imageUrl: 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=600&q=80' },
  { id: 'f-r2', name: 'House White Wine', description: 'Crisp Chardonnay — citrus, vanilla and light oak.', price: 8.00, branchId: null, isAvailable: true, category: 'DRINK', imageUrl: 'https://images.unsplash.com/photo-1559261950-bb721df7e24b?auto=format&fit=crop&w=600&q=80' },
  { id: 'f-r3', name: 'Craft IPA', description: 'British craft India Pale Ale — hoppy and refreshing.', price: 6.50, branchId: null, isAvailable: true, category: 'DRINK', imageUrl: 'https://images.unsplash.com/photo-1535958636474-b021ee887b13?auto=format&fit=crop&w=600&q=80' },
  { id: 'f-r4', name: 'Espresso Martini', description: 'Vodka, Kahlúa, fresh espresso, vanilla syrup.', price: 11.50, branchId: null, isAvailable: true, category: 'DRINK', imageUrl: 'https://images.unsplash.com/photo-1545438102-799c3991ffb2?auto=format&fit=crop&w=600&q=80' },
];

const IMAGE_OVERRIDES: Record<string, string> = {
  'Bone Marrow Royale': '/images/bone-marrow-royale.jpg',
  'Seared Scallops': '/images/seared-scallops.jpg',
  'Beef Carpaccio': '/images/beef-carpaccio.jpg',
  'Crispy Calamari': '/images/crispy-calamari.jpg',
  'French Onion Soup': '/images/french-onion-soup.jpg',
  'Signature Dry-Aged Tomahawk': '/images/tomahawk.jpg',
  'Wagyu Ribeye (300g)': '/images/ribeye.jpg',
  'Wood-Fired Ribeye (400g)': '/images/wood-fired-ribeye.jpg',
  'Fillet Medallion (250g)': '/images/fillet-medallion.jpg',
  'T-Bone (600g)': '/images/t-bone.jpg',
  'New York Striploin (350g)': '/images/striploin.jpg',
  'Picanha (300g)': '/images/picanha.jpg',
  'Surf & Turf': '/images/surf-turf.jpg',
  'Lamb Rack': '/images/lamb-rack.jpg',
  'Truffle Parmesan Fries': '/images/truffle-fries.jpg',
  'Creamy Mashed Potato': '/images/mashed-potato.jpg',
  'Garlic Butter Mushrooms': '/images/garlic-mushrooms.jpg',
  'Charred Broccolini': '/images/broccolini.jpg',
  'Mac & Cheese Croquettes': '/images/mac-cheese-croquettes.jpg',
  'Creamed Spinach': '/images/creamed-spinach.jpg',
  'Peppercorn Sauce': '/images/peppercorn-sauce.jpg',
  'Béarnaise Sauce': '/images/bearnaise-sauce.jpg',
  'Red Wine Jus': '/images/red-wine-jus.jpg',
  'Chimichurri': '/images/chimichurri.jpg',
  'Chocolate Fondant': '/images/fondant.jpg',
  'New York Cheesecake': '/images/cheesecake.jpg',
  'Crème Brûlée': '/images/creme-brulee.jpg',
  'Sticky Toffee Pudding': '/images/toffee-pudding.jpg',
  'House Red Wine': '/images/red-wine.jpg',
  'House White Wine': '/images/white-wine.jpg',
  'Craft IPA': '/images/ipa.jpg',
  'Espresso Martini': '/images/martini.jpg',
};

const CATEGORY_LABELS: Record<string, string> = {
  STARTER: 'Starters', MAIN: 'Mains', SIDE: 'Sides',
  SAUCE: 'Sauces', DESSERT: 'Desserts', DRINK: 'Drinks',
};
const CATEGORY_ORDER = ['STARTER', 'MAIN', 'SIDE', 'SAUCE', 'DESSERT', 'DRINK'];


interface BackendMenuItem {
  id: string; name: string; description: string;
  price: number | string; category?: string;
  branchId?: string | null; isAvailable?: boolean; imageUrl?: string;
}

interface StorefrontMenuItemWithCategory extends StorefrontMenuItem {
  category?: string;
}

function normalizeMenuItem(item: BackendMenuItem): StorefrontMenuItemWithCategory {
  return {
    id: item.id, name: item.name, description: item.description, isAvailable: item.isAvailable ?? true,
    price: Number(item.price), branchId: item.branchId ?? null,
    category: item.category ?? 'OTHER',
    imageUrl: IMAGE_OVERRIDES[item.name] ?? item.imageUrl,
  };
}

function getCategoryFromItem(item: StorefrontMenuItemWithCategory): string {
  if (item.category && item.category !== 'OTHER') return item.category;
  const id = item.id;
  if (id.startsWith('f-s')) return 'STARTER';
  if (id.startsWith('f-m')) return 'MAIN';
  if (id.startsWith('f-d')) return 'SIDE';
  if (id.startsWith('f-e')) return 'DESSERT';
  if (id.startsWith('f-r')) return 'DRINK';
  return 'OTHER';
}

export default function MenuPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [branches, setBranches] = useState<RestaurantBranch[]>([]);
  const [menuItems, setMenuItems] = useState<StorefrontMenuItem[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState('');
  const [activeCategory, setActiveCategory] = useState('ALL');
  const [cart, setCart] = useState<CartItem[]>(() => {
    try { return JSON.parse(window.localStorage.getItem(CART_KEY) ?? '[]') as CartItem[]; }
    catch { return []; }
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [backendOffline, setBackendOffline] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        setLoading(true);
        setBackendOffline(false);
        const [branchesRes, menuRes] = await Promise.all([
          api.get<RestaurantBranch[]>('/api/branches'),
          api.get<BackendMenuItem[]>('/api/menu'),
        ]);
        if (!mounted) return;
        const fetchedBranches = Array.isArray(branchesRes.data) ? branchesRes.data : FALLBACK_BRANCHES;
        const fetchedMenu = Array.isArray(menuRes.data) ? menuRes.data.map(normalizeMenuItem) : FALLBACK_MENU;
        setBranches(fetchedBranches);
        setMenuItems(fetchedMenu.length > 0 ? fetchedMenu : FALLBACK_MENU);
        if (!selectedBranchId && fetchedBranches[0]) setSelectedBranchId(fetchedBranches[0].id);
      } catch {
        if (mounted) {
          setBackendOffline(true);
          setBranches(FALLBACK_BRANCHES);
          setMenuItems(FALLBACK_MENU);
          if (!selectedBranchId) setSelectedBranchId(FALLBACK_BRANCHES[0]?.id ?? '');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    void load();
    return () => { mounted = false; };
  }, [selectedBranchId]);

  useEffect(() => {
    window.localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);

  const selectedBranch = branches.find((b) => b.id === selectedBranchId) ?? branches[0];

  const branchItems = useMemo(
    () => menuItems.filter((item) => !item.branchId || item.branchId === selectedBranchId),
    [menuItems, selectedBranchId]
  );

  const availableCategories = useMemo(() => {
    const cats = new Set(branchItems.map((item) => getCategoryFromItem(item as any)).filter(Boolean) as string[]);
    return CATEGORY_ORDER.filter((c) => cats.has(c));
  }, [branchItems]);

  const scopedItems = useMemo(() => {
    const byCategory = activeCategory === 'ALL'
      ? branchItems
      : branchItems.filter((item) => getCategoryFromItem(item) === activeCategory);
    if (!searchQuery.trim()) return byCategory;
    const q = searchQuery.toLowerCase();
    return byCategory.filter(
      (item) => item.name.toLowerCase().includes(q) || item.description.toLowerCase().includes(q)
    );
  }, [branchItems, activeCategory, searchQuery]);

  const cartTotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);

  function addToCart(item: StorefrontMenuItem) {
    setCart((prev) => {
      const existing = prev.find((c) => c.menuId === item.id);
      if (existing) return prev.map((c) => c.menuId === item.id ? { ...c, quantity: c.quantity + 1 } : c);
      return [...prev, { menuId: item.id, title: item.name, quantity: 1, price: item.price }];
    });
    setStatus(`${item.name} added to cart.`);
    setError('');
  }

  function updateQty(menuId: string, quantity: number) {
    setCart((prev) => prev.map((i) => i.menuId === menuId ? { ...i, quantity: Math.max(1, quantity) } : i));
  }

  function removeFromCart(menuId: string) {
    setCart((prev) => prev.filter((i) => i.menuId !== menuId));
  }

  function handleCheckout() {
    setError('');
    setStatus('');
    if (!selectedBranch) { setError('Please select a branch.'); return; }
    if (cart.length === 0) { setError('Add at least one item to your cart.'); return; }
    const state: OrderCheckoutState = { branch: selectedBranch, items: cart };
    navigate('/checkout', { state });
  }

  if (loading) return <LoadingSpinner label="Loading menu..." />;

  return (
    <div className="space-y-10 py-6 max-w-6xl mx-auto">
      <div className="flex flex-col gap-2">
        <span className="text-[11px] uppercase tracking-[0.25em] text-brand-accent font-bold">STEAKZ — Our Menu</span>
        <h1 className="text-4xl font-serif font-light tracking-tight text-text-main">
          Choose your branch and build your order.
        </h1>
        <p className="text-sm text-text-muted max-w-xl">
          {user
            ? 'Select a branch, add items to your cart and proceed to checkout.'
            : 'Browse our menu freely — build your cart and order as a guest.'}
        </p>
      </div>

      <section className="card stack">
        {/* Controls */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-2xl font-semibold">Menu</h2>
            <p className="text-sm text-text-muted mt-1">{branchItems.length} items at this location.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="space-y-1.5 text-xs font-semibold text-text-muted">
              Branch
              <select
                value={selectedBranchId}
                onChange={(e) => { setSelectedBranchId(e.target.value); setActiveCategory('ALL'); }}
                className="w-full px-4 py-2.5 rounded-lg border border-brand-warm bg-bg-nude-canvas/40 text-sm text-text-main block mt-1.5"
              >
                {branches.map((b) => <option key={b.id} value={b.id}>{b.name} — {b.location || b.city}</option>)}
              </select>
            </label>
          </div>
        </div>

        {(backendOffline || error || status) && (
          <div className="grid gap-2">
            {backendOffline && <Alert type="info">Showing sample menu — backend offline.</Alert>}
            {error  && <Alert type="error">{error}</Alert>}
            {status && <Alert type="success">{status}</Alert>}
          </div>
        )}

        {/* Search bar */}
        <div className="relative">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted text-sm pointer-events-none">🔍</span>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setActiveCategory('ALL'); }}
            placeholder="Search menu items…"
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-brand-warm bg-bg-nude-canvas/40 text-sm text-text-main"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-main text-lg leading-none transition-colors"
            >
              ×
            </button>
          )}
        </div>

        {/* Category tabs */}
        {availableCategories.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setActiveCategory('ALL')}
              className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider transition ${activeCategory === 'ALL' ? 'bg-brand-gold text-white' : 'bg-brand-warm/40 text-text-muted hover:bg-brand-warm'}`}>
              All ({branchItems.length})
            </button>
            {availableCategories.map((cat) => {
              const count = branchItems.filter((i) => getCategoryFromItem(i) === cat).length;
              return (
                <button key={cat} onClick={() => setActiveCategory(cat)}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider transition ${activeCategory === cat ? 'bg-brand-gold text-white' : 'bg-brand-warm/40 text-text-muted hover:bg-brand-warm'}`}>
                  {CATEGORY_LABELS[cat] ?? cat} ({count})
                </button>
              );
            })}
          </div>
        )}

        {/* Menu grid + Cart */}
        <div className="grid gap-6 lg:grid-cols-[1.6fr_0.9fr]">
          <div className="grid gap-4">
            {scopedItems.length === 0 ? (
              <div className="rounded-3xl border border-brand-warm/40 bg-white p-6 text-sm text-text-muted">No items for this selection.</div>
            ) : (
              scopedItems.map((item) => (
                <article key={item.id} className="card-lift rounded-3xl border border-brand-warm/40 bg-white overflow-hidden shadow-sm flex min-h-[120px]">
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.name} className="w-32 h-full object-cover shrink-0" />
                  ) : (
                    <div className="w-32 h-full bg-slate-900 flex items-center justify-center text-2xl shrink-0">🥩</div>
                  )}
                  {/* Content */}
                  <div className="p-5 flex flex-col justify-between flex-1">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                      <div>
                        <h3 className="text-base font-semibold text-text-main">{item.name}</h3>
                        <p className="text-xs text-text-muted mt-1 leading-relaxed line-clamp-2">{item.description}</p>
                      </div>
                      <p className="text-lg font-semibold text-brand-gold whitespace-nowrap shrink-0">£{item.price.toFixed(2)}</p>
                    </div>
                    <button type="button" onClick={() => addToCart(item)}
                      className="mt-3 self-start rounded-lg bg-brand-gold px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#b08e4f] transition">
                      Add to Cart
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>

          {/* Cart */}
          <aside className="rounded-3xl border border-brand-warm/40 bg-white p-5 shadow-sm self-start sticky top-6">
            <h3 className="text-base font-semibold text-text-main">Your Cart</h3>
            {cart.length === 0 ? (
              <p className="mt-4 text-sm text-text-muted">Your cart is empty.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {cart.map((item) => (
                  <div key={item.menuId} className="rounded-2xl border border-brand-warm/30 p-3 bg-bg-nude-sidebar/40">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="font-semibold text-text-main text-sm">{item.title}</p>
                        <p className="text-xs text-text-muted">£{item.price.toFixed(2)} each</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button type="button" onClick={() => { if (item.quantity <= 1) removeFromCart(item.menuId); else updateQty(item.menuId, item.quantity - 1); }}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-brand-warm text-sm font-semibold hover:bg-bg-nude-canvas">—</button>     
                        <span className="min-w-[1.5rem] text-center text-sm font-semibold">{item.quantity}</span>
                        <button type="button" onClick={() => updateQty(item.menuId, item.quantity + 1)}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-brand-warm text-sm font-semibold hover:bg-bg-nude-canvas">+</button>       
                      </div>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-sm">
                      <span className="text-text-muted">Subtotal</span>
                      <span className="font-semibold">£{(item.price * item.quantity).toFixed(2)}</span>
                    </div>
                  </div>
                ))}
                <div className="rounded-2xl border border-brand-warm/30 bg-white p-4 text-sm">
                  <div className="flex items-center justify-between font-semibold text-base">
                    <span>Total</span>
                    <span className="text-brand-gold">£{cartTotal.toFixed(2)}</span>
                  </div>
                  <p className="text-xs text-text-muted mt-1">{cart.reduce((n, i) => n + i.quantity, 0)} item(s)</p>
                </div>
              </div>
            )}
            <button type="button" onClick={handleCheckout} disabled={cart.length === 0}
              className="mt-5 w-full rounded-lg bg-brand-gold px-4 py-3 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#b08e4f] disabled:opacity-50 transition">      
              {user ? 'Continue to Checkout' : 'Proceed to Checkout'}
            </button>
          </aside>
        </div>
      </section>
    </div>
  );
}
