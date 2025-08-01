import React, { useState, useEffect } from 'react';
import './App.css';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { Textarea } from './components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './components/ui/card';
import { Badge } from './components/ui/badge';
import { Separator } from './components/ui/separator';
import { Alert, AlertDescription } from './components/ui/alert';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/ui/tabs';
import { Label } from './components/ui/label';
import { Calendar } from './components/ui/calendar';
import { 
  ShoppingBag, 
  Plus, 
  Edit, 
  Trash2, 
  MessageCircle, 
  Store, 
  Settings,
  Search,
  Filter,
  Phone,
  Clock,
  QrCode,
  LogIn,
  LogOut,
  User,
  Upload,
  ShoppingCart,
  Calendar as CalendarIcon,
  BarChart,
  Palette,
  Coffee,
  Smartphone,
  Shirt,
  Camera
} from 'lucide-react';

const App = () => {
  const [products, setProducts] = useState([]);
  const [store, setStore] = useState({});
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState('catalogo'); // 'catalogo', 'admin', 'login'
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [alert, setAlert] = useState(null);
  const [user, setUser] = useState(null);
  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);
  const [qrCode, setQrCode] = useState('');
  const [analytics, setAnalytics] = useState(null);

  // Form states
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [registerForm, setRegisterForm] = useState({ email: '', password: '', nome: '' });
  const [isRegister, setIsRegister] = useState(false);
  
  const [productForm, setProductForm] = useState({
    nome: '',
    descricao: '',
    preco: '',
    categoria: 'Geral',
    imagem_url: '',
    estoque: 0
  });

  const [storeForm, setStoreForm] = useState({
    nome: '',
    descricao: '',
    whatsapp: '',
    cor_tema: '#059669',
    horario_funcionamento: '',
    endereco: '',
    agendamento_ativo: false
  });

  const [orderObservacoes, setOrderObservacoes] = useState('');
  const [orderAgendamento, setOrderAgendamento] = useState('');

  const backendUrl = process.env.REACT_APP_BACKEND_URL;

  // Load initial data
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const lojaParam = urlParams.get('loja');
    
    Promise.all([
      loadProducts(), 
      loadStore(lojaParam),
      checkAuthToken()
    ]).finally(() => setLoading(false));
  }, []);

  const checkAuthToken = () => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    
    if (token && userData) {
      setUser(JSON.parse(userData));
      setCurrentView('admin');
    }
  };

  const loadProducts = async (ownerEmail = null) => {
    try {
      let url = `${backendUrl}/api/products`;
      if (ownerEmail) {
        url += `?owner_email=${ownerEmail}`;
      }
      
      const response = await fetch(url);
      const data = await response.json();
      setProducts(data.products || []);
    } catch (error) {
      console.error('Erro ao carregar produtos:', error);
      showAlert('Erro ao carregar produtos', 'error');
    }
  };

  const loadStore = async (storeEmail = null) => {
    try {
      let url = `${backendUrl}/api/store`;
      if (storeEmail) {
        url += `?store_email=${storeEmail}`;
      }
      
      const response = await fetch(url);
      const data = await response.json();
      const storeData = data.store || {};
      setStore(storeData);
      setStoreForm(storeData);
    } catch (error) {
      console.error('Erro ao carregar loja:', error);
    }
  };

  const loadAnalytics = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${backendUrl}/api/analytics`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      setAnalytics(data);
    } catch (error) {
      console.error('Erro ao carregar analytics:', error);
    }
  };

  const generateQRCode = async () => {
    try {
      const response = await fetch(`${backendUrl}/api/store/qrcode?store_email=${user?.email || 'admin@vitrine.com'}`);
      const data = await response.json();
      setQrCode(data.qr_code);
    } catch (error) {
      showAlert('Erro ao gerar QR Code', 'error');
    }
  };

  const showAlert = (message, type = 'success') => {
    setAlert({ message, type });
    setTimeout(() => setAlert(null), 4000);
  };

  // Authentication functions
  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      formData.append('email', loginForm.email);
      formData.append('password', loginForm.password);

      const response = await fetch(`${backendUrl}/api/auth/login`, {
        method: 'POST',
        body: formData
      });

      const data = await response.json();
      
      if (data.error === 'license_expired') {
        showAlert(`Licença expirada! Entre em contato: WhatsApp ${data.details.whatsapp} ou PIX ${data.details.pix}`, 'error');
        return;
      }

      if (response.ok) {
        localStorage.setItem('token', data.access_token);
        localStorage.setItem('user', JSON.stringify(data.user));
        setUser(data.user);
        setCurrentView('admin');
        showAlert('Login realizado com sucesso!');
        loadProducts();
        loadStore(data.user.email);
      } else {
        showAlert(data.detail || 'Erro no login', 'error');
      }
    } catch (error) {
      showAlert('Erro ao fazer login', 'error');
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      formData.append('email', registerForm.email);
      formData.append('password', registerForm.password);
      formData.append('nome', registerForm.nome);

      const response = await fetch(`${backendUrl}/api/auth/register`, {
        method: 'POST',
        body: formData
      });

      const data = await response.json();
      
      if (response.ok) {
        showAlert('Conta criada com sucesso! Faça login agora.');
        setIsRegister(false);
        setRegisterForm({ email: '', password: '', nome: '' });
      } else {
        showAlert(data.detail || 'Erro no registro', 'error');
      }
    } catch (error) {
      showAlert('Erro ao criar conta', 'error');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setCurrentView('login');
    showAlert('Logout realizado com sucesso!');
  };

  const handleProductSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('produto', JSON.stringify({
        ...productForm,
        preco: parseFloat(productForm.preco),
        estoque: parseInt(productForm.estoque)
      }));

      const response = await fetch(`${backendUrl}/api/products`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });

      const data = await response.json();
      
      if (response.ok) {
        showAlert('Produto criado com sucesso!');
        setProductForm({ nome: '', descricao: '', preco: '', categoria: 'Geral', imagem_url: '', estoque: 0 });
        loadProducts();
      } else {
        showAlert(data.detail || 'Erro ao criar produto', 'error');
      }
    } catch (error) {
      showAlert('Erro ao criar produto', 'error');
    }
  };

  const handleImageUpload = async (file) => {
    try {
      const token = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch(`${backendUrl}/api/products/upload-image`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });

      const data = await response.json();
      
      if (response.ok) {
        setProductForm({...productForm, imagem_url: `${backendUrl}${data.image_url}`});
        showAlert('Imagem enviada com sucesso!');
      }
    } catch (error) {
      showAlert('Erro ao enviar imagem', 'error');
    }
  };

  const handleStoreUpdate = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('loja', JSON.stringify(storeForm));

      const response = await fetch(`${backendUrl}/api/store`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });

      if (response.ok) {
        showAlert('Loja atualizada com sucesso!');
        setStore(storeForm);
      }
    } catch (error) {
      showAlert('Erro ao atualizar loja', 'error');
    }
  };

  const handleDeleteProduct = async (productId) => {
    if (!window.confirm('Deseja realmente remover este produto?')) return;
    
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${backendUrl}/api/products/${productId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        showAlert('Produto removido com sucesso!');
        loadProducts();
      }
    } catch (error) {
      showAlert('Erro ao remover produto', 'error');
    }
  };

  const addToCart = (product) => {
    const existingItem = cart.find(item => item.id === product.id);
    if (existingItem) {
      setCart(cart.map(item => 
        item.id === product.id 
          ? {...item, quantidade: item.quantidade + 1}
          : item
      ));
    } else {
      setCart([...cart, {...product, quantidade: 1}]);
    }
    showAlert('Produto adicionado ao carrinho!');
  };

  const removeFromCart = (productId) => {
    setCart(cart.filter(item => item.id !== productId));
  };

  const updateCartQuantity = (productId, quantidade) => {
    if (quantidade === 0) {
      removeFromCart(productId);
      return;
    }
    setCart(cart.map(item => 
      item.id === productId 
        ? {...item, quantidade}
        : item
    ));
  };

  const handleWhatsAppOrder = async (product, observacoes = '', agendamento = '') => {
    try {
      const params = new URLSearchParams({
        product_id: product.id,
        observacoes: observacoes,
        agendamento: agendamento
      });
      
      const response = await fetch(`${backendUrl}/api/whatsapp/order?${params}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      const data = await response.json();
      if (data.whatsapp_url) {
        window.open(data.whatsapp_url, '_blank');
      }
    } catch (error) {
      showAlert('Erro ao gerar pedido WhatsApp', 'error');
    }
  };

  const handleCartOrder = async () => {
    try {
      const orderData = {
        produtos: cart.map(item => ({
          id: item.id,
          nome: item.nome,
          preco: item.preco,
          quantidade: item.quantidade
        })),
        observacoes: orderObservacoes,
        agendamento: orderAgendamento
      };

      const response = await fetch(`${backendUrl}/api/whatsapp/order-summary`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderData)
      });

      const data = await response.json();
      if (data.whatsapp_url) {
        window.open(data.whatsapp_url, '_blank');
        setCart([]);
        setShowCart(false);
        setOrderObservacoes('');
        setOrderAgendamento('');
      }
    } catch (error) {
      showAlert('Erro ao gerar pedido do carrinho', 'error');
    }
  };

  // Filter products
  const filteredProducts = products.filter(product => {
    const matchesSearch = product.nome.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = !selectedCategory || product.categoria === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Get unique categories
  const categories = [...new Set(products.map(p => p.categoria))];

  // Demo products for empty catalog
  const demoProducts = [
    {
      id: 'demo-1',
      nome: 'Pizza Margherita',
      descricao: 'Massa artesanal, molho de tomate e mussarela',
      preco: 35.90,
      categoria: 'Pizzas',
      imagem_url: 'https://images.unsplash.com/photo-1679954570743-fadc1f2953f4'
    },
    {
      id: 'demo-2', 
      nome: 'Hambúrguer Artesanal',
      descricao: 'Pão brioche, blend 180g, queijo e salada',
      preco: 28.50,
      categoria: 'Hambúrguers',
      imagem_url: 'https://images.unsplash.com/photo-1671103977144-742df78811ee'
    },
    {
      id: 'demo-3',
      nome: 'Açaí na Tigela',
      descricao: 'Açaí natural com granola e frutas',
      preco: 15.90,
      categoria: 'Açaí',
      imagem_url: 'https://images.unsplash.com/photo-1645035687160-e587e0f1a949'
    },
    {
      id: 'demo-4',
      nome: 'Suco Natural',
      descricao: 'Suco de frutas naturais 500ml',
      preco: 8.90,
      categoria: 'Bebidas',
      imagem_url: 'https://images.unsplash.com/photo-1647884440187-574c6c77c7e7'
    }
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 to-teal-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto mb-4"></div>
          <p className="text-emerald-600 font-medium">Carregando Vitrine Express...</p>
        </div>
      </div>
    );
  }

  // Login/Register view
  if (currentView === 'login' || !user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-teal-100 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="bg-emerald-600 rounded-lg p-3 w-16 h-16 mx-auto mb-4 flex items-center justify-center">
              <Store className="h-8 w-8 text-white" />
            </div>
            <CardTitle className="text-2xl">
              {isRegister ? 'Criar Conta' : 'Vitrine Express'}
            </CardTitle>
            <CardDescription>
              {isRegister ? 'Crie sua conta para gerenciar sua loja' : 'Faça login para acessar o painel admin'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isRegister ? (
              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <Label>Nome</Label>
                  <Input
                    value={registerForm.nome}
                    onChange={(e) => setRegisterForm({...registerForm, nome: e.target.value})}
                    placeholder="Seu nome"
                    required
                  />
                </div>
                <div>
                  <Label>Email</Label>
                  <Input
                    type="email"
                    value={registerForm.email}
                    onChange={(e) => setRegisterForm({...registerForm, email: e.target.value})}
                    placeholder="seu@email.com"
                    required
                  />
                </div>
                <div>
                  <Label>Senha</Label>
                  <Input
                    type="password"
                    value={registerForm.password}
                    onChange={(e) => setRegisterForm({...registerForm, password: e.target.value})}
                    placeholder="••••••••"
                    required
                  />
                </div>
                <Button type="submit" className="w-full">Criar Conta</Button>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => setIsRegister(false)}
                >
                  Já tenho conta
                </Button>
              </form>
            ) : (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <Label>Email</Label>
                  <Input
                    type="email"
                    value={loginForm.email}
                    onChange={(e) => setLoginForm({...loginForm, email: e.target.value})}
                    placeholder="admin@vitrine.com"
                    required
                  />
                </div>
                <div>
                  <Label>Senha</Label>
                  <Input
                    type="password"
                    value={loginForm.password}
                    onChange={(e) => setLoginForm({...loginForm, password: e.target.value})}
                    placeholder="admin123"
                    required
                  />
                </div>
                <Button type="submit" className="w-full">Entrar</Button>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => setIsRegister(true)}
                >
                  Criar nova conta
                </Button>
              </form>
            )}
            
            <div className="mt-6 pt-4 border-t text-center">
              <Button
                variant="ghost"
                onClick={() => setCurrentView('catalogo')}
              >
                Ver catálogo público
              </Button>
            </div>
          </CardContent>
        </Card>

        {alert && (
          <div className="fixed top-4 right-4 max-w-md">
            <Alert className={alert.type === 'error' ? 'border-red-500 bg-red-50' : 'border-emerald-500 bg-emerald-50'}>
              <AlertDescription className={alert.type === 'error' ? 'text-red-700' : 'text-emerald-700'}>
                {alert.message}
              </AlertDescription>
            </Alert>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-teal-100" style={{
      background: store.cor_tema ? 
        `linear-gradient(135deg, ${store.cor_tema}10 0%, ${store.cor_tema}20 100%)` : 
        'linear-gradient(135deg, #f0fdfa 0%, #ccfbf1 100%)'
    }}>
      {/* Header */}
      <header className="bg-white border-b border-emerald-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="bg-emerald-600 rounded-lg p-2" style={{
                backgroundColor: store.cor_tema || '#059669'
              }}>
                <Store className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">
                  {store.nome || 'Vitrine Express'}
                </h1>
                <p className="text-sm text-gray-500">
                  {store.descricao || 'Catálogo Virtual Completo'}
                </p>
              </div>
            </div>
            
            <nav className="flex items-center space-x-4">
              {/* Cart button for public view */}
              {currentView === 'catalogo' && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowCart(true)}
                  className="relative"
                >
                  <ShoppingCart className="h-4 w-4" />
                  {cart.length > 0 && (
                    <Badge className="absolute -top-2 -right-2 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs">
                      {cart.length}
                    </Badge>
                  )}
                </Button>
              )}
              
              <Button
                variant={currentView === 'catalogo' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setCurrentView('catalogo')}
                className="flex items-center space-x-2"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>Catálogo</span>
              </Button>
              
              {user && (
                <Button
                  variant={currentView === 'admin' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => {
                    setCurrentView('admin');
                    loadAnalytics();
                  }}
                  className="flex items-center space-x-2"
                >
                  <Settings className="h-4 w-4" />
                  <span>Admin</span>
                </Button>
              )}
              
              {user ? (
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-600">Olá, {user.nome || user.email}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleLogout}
                  >
                    <LogOut className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentView('login')}
                >
                  <LogIn className="h-4 w-4 mr-2" />
                  Login
                </Button>
              )}
            </nav>
          </div>
        </div>
      </header>

      {/* Alert */}
      {alert && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4">
          <Alert className={alert.type === 'error' ? 'border-red-500 bg-red-50' : 'border-emerald-500 bg-emerald-50'}>
            <AlertDescription className={alert.type === 'error' ? 'text-red-700' : 'text-emerald-700'}>
              {alert.message}
            </AlertDescription>
          </Alert>
        </div>
      )}

      {/* Cart Dialog */}
      <Dialog open={showCart} onOpenChange={setShowCart}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <ShoppingCart className="h-5 w-5" />
              <span>Carrinho de Compras ({cart.length})</span>
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 max-h-96 overflow-y-auto">
            {cart.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                Carrinho vazio
              </div>
            ) : (
              cart.map(item => (
                <div key={item.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex-1">
                    <h3 className="font-medium">{item.nome}</h3>
                    <p className="text-sm text-gray-500">R$ {item.preco?.toFixed(2)}</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => updateCartQuantity(item.id, item.quantidade - 1)}
                    >
                      -
                    </Button>
                    <span className="w-8 text-center">{item.quantidade}</span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => updateCartQuantity(item.id, item.quantidade + 1)}
                    >
                      +
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeFromCart(item.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>

          {cart.length > 0 && (
            <div className="space-y-4 pt-4 border-t">
              <div className="text-lg font-bold">
                Total: R$ {cart.reduce((sum, item) => sum + (item.preco * item.quantidade), 0).toFixed(2)}
              </div>
              
              <div>
                <Label>Observações</Label>
                <Textarea
                  value={orderObservacoes}
                  onChange={(e) => setOrderObservacoes(e.target.value)}
                  placeholder="Observações especiais..."
                />
              </div>
              
              {store.agendamento_ativo && (
                <div>
                  <Label>Agendamento (opcional)</Label>
                  <Input
                    type="datetime-local"
                    value={orderAgendamento}
                    onChange={(e) => setOrderAgendamento(e.target.value)}
                  />
                </div>
              )}
              
              <Button
                onClick={handleCartOrder}
                className="w-full bg-green-600 hover:bg-green-700"
              >
                <MessageCircle className="h-4 w-4 mr-2" />
                Finalizar Pedido no WhatsApp
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {currentView === 'catalogo' ? (
          <div>
            {/* Store Info */}
            <div className="text-center mb-8 p-6 rounded-lg bg-white/80 backdrop-blur-sm">
              {store.logo_url && (
                <img src={store.logo_url} alt="Logo" className="h-16 mx-auto mb-4" />
              )}
              <h2 className="text-3xl font-bold text-gray-900 mb-2">
                {store.nome || 'Vitrine Express'}
              </h2>
              <p className="text-gray-600 mb-4">
                {store.descricao || 'Catálogo de produtos com pedidos via WhatsApp'}
              </p>
              
              <div className="flex flex-wrap justify-center items-center gap-6 text-sm text-gray-500">
                <div className="flex items-center space-x-2">
                  <Phone className="h-4 w-4" />
                  <span>WhatsApp: +55 {store.whatsapp || '69993882222'}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Clock className="h-4 w-4" />
                  <span>{store.horario_funcionamento || 'Segunda a Sexta: 8h às 18h'}</span>
                </div>
                {store.endereco && (
                  <div className="flex items-center space-x-2">
                    <Store className="h-4 w-4" />
                    <span>{store.endereco}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Search and Filter */}
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Buscar produtos..."
                  className="pl-9 bg-white/80 backdrop-blur-sm"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              
              <select 
                className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white/80 backdrop-blur-sm"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                <option value="">Todas as categorias</option>
                {categories.map(category => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </div>

            {/* Products Grid */}
            {(filteredProducts.length === 0 && products.length === 0) ? (
              <div>
                <div className="text-center py-12 mb-8">
                  <ShoppingBag className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-500 mb-2">
                    Catálogo em Construção
                  </h3>
                  <p className="text-gray-400 mb-4">
                    Esta loja ainda não tem produtos cadastrados, mas veja alguns exemplos:
                  </p>
                </div>
                
                {/* Demo products */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {demoProducts.map((product) => (
                    <Card key={product.id} className="hover:shadow-lg transition-shadow duration-200 bg-white/90 backdrop-blur-sm">
                      <div className="aspect-square bg-gray-100 rounded-t-lg overflow-hidden">
                        <img 
                          src={product.imagem_url} 
                          alt={product.nome}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      
                      <CardHeader className="pb-3">
                        <div className="flex justify-between items-start">
                          <CardTitle className="text-lg">{product.nome}</CardTitle>
                          <Badge variant="secondary">{product.categoria}</Badge>
                        </div>
                        <CardDescription className="text-sm">
                          {product.descricao}
                        </CardDescription>
                      </CardHeader>
                      
                      <CardContent>
                        <div className="flex justify-between items-center">
                          <div className="text-2xl font-bold text-emerald-600">
                            R$ {product.preco?.toFixed(2)}
                          </div>
                          <Button 
                            className="bg-green-600 hover:bg-green-700"
                            disabled
                          >
                            <MessageCircle className="h-4 w-4 mr-2" />
                            Demo
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="text-center py-12">
                <ShoppingBag className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-500 mb-2">
                  Nenhum produto encontrado
                </h3>
                <p className="text-gray-400">
                  Tente ajustar os filtros
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {filteredProducts.map((product) => (
                  <Card key={product.id} className="hover:shadow-lg transition-shadow duration-200 bg-white/90 backdrop-blur-sm">
                    <div className="aspect-square bg-gray-100 rounded-t-lg overflow-hidden">
                      {product.imagem_url ? (
                        <img 
                          src={product.imagem_url} 
                          alt={product.nome}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="flex items-center justify-center h-full">
                          <ShoppingBag className="h-12 w-12 text-gray-300" />
                        </div>
                      )}
                    </div>
                    
                    <CardHeader className="pb-3">
                      <div className="flex justify-between items-start">
                        <CardTitle className="text-lg">{product.nome}</CardTitle>
                        <Badge variant="secondary">{product.categoria}</Badge>
                      </div>
                      <CardDescription className="text-sm">
                        {product.descricao}
                      </CardDescription>
                      {product.estoque > 0 && (
                        <p className="text-xs text-gray-500">Estoque: {product.estoque}</p>
                      )}
                    </CardHeader>
                    
                    <CardContent>
                      <div className="flex justify-between items-center gap-2">
                        <div className="text-2xl font-bold text-emerald-600">
                          R$ {product.preco?.toFixed(2)}
                        </div>
                        <div className="flex gap-2">
                          <Button 
                            variant="outline"
                            size="sm"
                            onClick={() => addToCart(product)}
                          >
                            <ShoppingCart className="h-4 w-4" />
                          </Button>
                          <Button 
                            className="bg-green-600 hover:bg-green-700"
                            size="sm"
                            onClick={() => handleWhatsAppOrder(product)}
                          >
                            <MessageCircle className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Admin Panel */
          <div className="space-y-8">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900">Painel Administrativo</h2>
              {user && (
                <Badge variant="outline" className="text-sm">
                  Plano: {user.plano} | {user.email}
                </Badge>
              )}
            </div>

            <Tabs defaultValue="produtos" className="space-y-6">
              <TabsList className="grid w-full grid-cols-5">
                <TabsTrigger value="produtos">Produtos</TabsTrigger>
                <TabsTrigger value="loja">Loja</TabsTrigger>
                <TabsTrigger value="qrcode">QR Code</TabsTrigger>
                <TabsTrigger value="analytics">Analytics</TabsTrigger>
                <TabsTrigger value="config">Config</TabsTrigger>
              </TabsList>

              <TabsContent value="produtos" className="space-y-6">
                {/* Add Product Form */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Plus className="h-5 w-5" />
                      <span>Adicionar Produto</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleProductSubmit} className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="nome">Nome do Produto</Label>
                          <Input
                            id="nome"
                            required
                            value={productForm.nome}
                            onChange={(e) => setProductForm({...productForm, nome: e.target.value})}
                            placeholder="Ex: Pizza Margherita"
                          />
                        </div>
                        <div>
                          <Label htmlFor="preco">Preço (R$)</Label>
                          <Input
                            id="preco"
                            type="number"
                            step="0.01"
                            required
                            value={productForm.preco}
                            onChange={(e) => setProductForm({...productForm, preco: e.target.value})}
                            placeholder="25.90"
                          />
                        </div>
                        <div>
                          <Label htmlFor="categoria">Categoria</Label>
                          <Input
                            id="categoria"
                            value={productForm.categoria}
                            onChange={(e) => setProductForm({...productForm, categoria: e.target.value})}
                            placeholder="Ex: Pizzas, Bebidas, Sobremesas"
                          />
                        </div>
                        <div>
                          <Label htmlFor="estoque">Estoque</Label>
                          <Input
                            id="estoque"
                            type="number"
                            value={productForm.estoque}
                            onChange={(e) => setProductForm({...productForm, estoque: e.target.value})}
                            placeholder="0"
                          />
                        </div>
                      </div>
                      
                      <div>
                        <Label>Imagem</Label>
                        <div className="flex gap-2">
                          <Input
                            type="url"
                            value={productForm.imagem_url}
                            onChange={(e) => setProductForm({...productForm, imagem_url: e.target.value})}
                            placeholder="https://exemplo.com/imagem.jpg"
                            className="flex-1"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => document.getElementById('image-upload').click()}
                          >
                            <Upload className="h-4 w-4" />
                          </Button>
                          <input
                            id="image-upload"
                            type="file"
                            accept="image/*"
                            style={{ display: 'none' }}
                            onChange={(e) => {
                              const file = e.target.files[0];
                              if (file) handleImageUpload(file);
                            }}
                          />
                        </div>
                      </div>

                      <div>
                        <Label htmlFor="descricao">Descrição</Label>
                        <Textarea
                          id="descricao"
                          value={productForm.descricao}
                          onChange={(e) => setProductForm({...productForm, descricao: e.target.value})}
                          placeholder="Descreva seu produto..."
                          rows={3}
                        />
                      </div>
                      <Button type="submit" className="w-full">
                        <Plus className="h-4 w-4 mr-2" />
                        Adicionar Produto
                      </Button>
                    </form>
                  </CardContent>
                </Card>

                {/* Products List */}
                <Card>
                  <CardHeader>
                    <CardTitle>Produtos Cadastrados ({products.length})</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {products.length === 0 ? (
                      <div className="text-center py-8 text-gray-500">
                        Nenhum produto cadastrado ainda.
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {products.map((product) => (
                          <div key={product.id} className="flex items-center justify-between p-4 border rounded-lg">
                            <div className="flex items-center space-x-4 flex-1">
                              {product.imagem_url && (
                                <img
                                  src={product.imagem_url}
                                  alt={product.nome}
                                  className="h-16 w-16 object-cover rounded"
                                />
                              )}
                              <div className="flex-1">
                                <div className="flex items-center space-x-3">
                                  <h3 className="font-medium">{product.nome}</h3>
                                  <Badge variant="outline">{product.categoria}</Badge>
                                </div>
                                <p className="text-sm text-gray-500 mt-1">{product.descricao}</p>
                                <div className="flex items-center space-x-4 mt-2">
                                  <p className="text-lg font-bold text-emerald-600">
                                    R$ {product.preco?.toFixed(2)}
                                  </p>
                                  {product.estoque > 0 && (
                                    <p className="text-sm text-gray-500">
                                      Estoque: {product.estoque}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center space-x-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleDeleteProduct(product.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="loja">
                <Card>
                  <CardHeader>
                    <CardTitle>Configurações da Loja</CardTitle>
                    <CardDescription>
                      Personalize as informações da sua loja
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleStoreUpdate} className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label>Nome da Loja</Label>
                          <Input 
                            value={storeForm.nome || ''} 
                            onChange={(e) => setStoreForm({...storeForm, nome: e.target.value})}
                            placeholder="Nome da sua loja" 
                          />
                        </div>
                        <div>
                          <Label>WhatsApp (apenas números)</Label>
                          <Input 
                            value={storeForm.whatsapp || ''} 
                            onChange={(e) => setStoreForm({...storeForm, whatsapp: e.target.value})}
                            placeholder="69993882222" 
                          />
                        </div>
                        <div>
                          <Label>Cor do Tema</Label>
                          <Input 
                            type="color"
                            value={storeForm.cor_tema || '#059669'} 
                            onChange={(e) => setStoreForm({...storeForm, cor_tema: e.target.value})}
                          />
                        </div>
                        <div>
                          <Label>Logo URL</Label>
                          <Input 
                            type="url"
                            value={storeForm.logo_url || ''} 
                            onChange={(e) => setStoreForm({...storeForm, logo_url: e.target.value})}
                            placeholder="https://exemplo.com/logo.png" 
                          />
                        </div>
                      </div>
                      
                      <div>
                        <Label>Descrição</Label>
                        <Textarea 
                          value={storeForm.descricao || ''} 
                          onChange={(e) => setStoreForm({...storeForm, descricao: e.target.value})}
                          placeholder="Descrição da sua loja" 
                        />
                      </div>
                      
                      <div>
                        <Label>Endereço (opcional)</Label>
                        <Input 
                          value={storeForm.endereco || ''} 
                          onChange={(e) => setStoreForm({...storeForm, endereco: e.target.value})}
                          placeholder="Rua da Loja, 123 - Centro" 
                        />
                      </div>
                      
                      <div>
                        <Label>Horário de Funcionamento</Label>
                        <Input 
                          value={storeForm.horario_funcionamento || ''} 
                          onChange={(e) => setStoreForm({...storeForm, horario_funcionamento: e.target.value})}
                          placeholder="Segunda a Sexta: 8h às 18h" 
                        />
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          id="agendamento"
                          checked={storeForm.agendamento_ativo || false}
                          onChange={(e) => setStoreForm({...storeForm, agendamento_ativo: e.target.checked})}
                        />
                        <Label htmlFor="agendamento">Ativar agendamento de pedidos</Label>
                      </div>
                      
                      <Button type="submit" className="w-full">
                        Salvar Configurações
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="qrcode">
                <Card>
                  <CardHeader>
                    <CardTitle>QR Code da Loja</CardTitle>
                    <CardDescription>
                      Compartilhe o QR Code para clientes acessarem seu catálogo
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="text-center">
                    {qrCode ? (
                      <div className="space-y-4">
                        <img src={qrCode} alt="QR Code" className="mx-auto max-w-xs" />
                        <p className="text-sm text-gray-500">
                          Clientes podem escanear este QR Code para acessar sua loja
                        </p>
                      </div>
                    ) : (
                      <Button onClick={generateQRCode} className="mb-4">
                        <QrCode className="h-4 w-4 mr-2" />
                        Gerar QR Code
                      </Button>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="analytics">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Produtos</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-3xl font-bold">
                        {analytics?.products_count || 0}
                      </div>
                      <p className="text-sm text-gray-500">Total cadastrados</p>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Cliques Hoje</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-3xl font-bold">
                        {analytics?.clicks_today || 0}
                      </div>
                      <p className="text-sm text-gray-500">WhatsApp hoje</p>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Atividade</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-3xl font-bold">
                        {analytics?.recent_activity?.length || 0}
                      </div>
                      <p className="text-sm text-gray-500">Ações recentes</p>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="config">
                <Card>
                  <CardHeader>
                    <CardTitle>Configurações Avançadas</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="p-4 bg-blue-50 rounded-lg">
                      <h3 className="font-medium text-blue-900 mb-2">Link Público da Loja</h3>
                      <p className="text-sm text-blue-700 mb-2">
                        Compartilhe este link para clientes acessarem seu catálogo:
                      </p>
                      <code className="bg-blue-100 px-2 py-1 rounded text-sm break-all">
                        https://0211e7de-76a7-4ab8-ac44-4f17817c3283.preview.emergentagent.com?loja={user?.email}
                      </code>
                    </div>
                    
                    <div className="p-4 bg-green-50 rounded-lg">
                      <h3 className="font-medium text-green-900 mb-2">Status do Plano</h3>
                      <p className="text-sm text-green-700">
                        Plano atual: <strong>{user?.plano || 'Free'}</strong>
                      </p>
                      <p className="text-sm text-green-600 mt-1">
                        Produtos: {products.length}/10 (Plano Free)
                      </p>
                    </div>
                    
                    <div className="p-4 bg-yellow-50 rounded-lg">
                      <h3 className="font-medium text-yellow-900 mb-2">Suporte</h3>
                      <p className="text-sm text-yellow-700">
                        Precisa de ajuda? Entre em contato:
                      </p>
                      <p className="text-sm text-yellow-600">
                        WhatsApp: +55 69 99388-2222
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white/80 backdrop-blur-sm border-t border-gray-200 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {store.nome || 'Vitrine Express'}
            </h3>
            <p className="text-gray-600 mb-4">
              {store.descricao || 'Sistema Completo de Catálogo Virtual'}
            </p>
            <div className="flex flex-wrap justify-center items-center gap-6 text-sm text-gray-500">
              <div className="flex items-center space-x-2">
                <MessageCircle className="h-4 w-4" />
                <span>WhatsApp: +55 {store.whatsapp || '69993882222'}</span>
              </div>
              <div className="flex items-center space-x-2">
                <Clock className="h-4 w-4" />
                <span>{store.horario_funcionamento || 'Segunda a Sexta: 8h às 18h'}</span>
              </div>
              {store.endereco && (
                <div className="flex items-center space-x-2">
                  <Store className="h-4 w-4" />
                  <span>{store.endereco}</span>
                </div>
              )}
            </div>
            <div className="mt-4 pt-4 border-t text-xs text-gray-400">
              Powered by Vitrine Express • Sistema SaaS completo
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;