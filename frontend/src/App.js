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
  QrCode
} from 'lucide-react';

const App = () => {
  const [products, setProducts] = useState([]);
  const [store, setStore] = useState({});
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState('catalogo'); // 'catalogo', 'admin'
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [alert, setAlert] = useState(null);

  // Form states
  const [productForm, setProductForm] = useState({
    nome: '',
    descricao: '',
    preco: '',
    categoria: 'Geral',
    imagem_url: ''
  });

  const backendUrl = process.env.REACT_APP_BACKEND_URL;

  // Load initial data
  useEffect(() => {
    Promise.all([loadProducts(), loadStore()])
      .finally(() => setLoading(false));
  }, []);

  const loadProducts = async () => {
    try {
      const response = await fetch(`${backendUrl}/api/products`);
      const data = await response.json();
      setProducts(data.products || []);
    } catch (error) {
      console.error('Erro ao carregar produtos:', error);
      showAlert('Erro ao carregar produtos', 'error');
    }
  };

  const loadStore = async () => {
    try {
      const response = await fetch(`${backendUrl}/api/store`);
      const data = await response.json();
      setStore(data.store || {});
    } catch (error) {
      console.error('Erro ao carregar loja:', error);
    }
  };

  const showAlert = (message, type = 'success') => {
    setAlert({ message, type });
    setTimeout(() => setAlert(null), 4000);
  };

  const handleProductSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(`${backendUrl}/api/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...productForm,
          preco: parseFloat(productForm.preco)
        })
      });

      if (response.ok) {
        showAlert('Produto criado com sucesso!');
        setProductForm({ nome: '', descricao: '', preco: '', categoria: 'Geral', imagem_url: '' });
        loadProducts();
      }
    } catch (error) {
      showAlert('Erro ao criar produto', 'error');
    }
  };

  const handleDeleteProduct = async (productId) => {
    if (!window.confirm('Deseja realmente remover este produto?')) return;
    
    try {
      const response = await fetch(`${backendUrl}/api/products/${productId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        showAlert('Produto removido com sucesso!');
        loadProducts();
      }
    } catch (error) {
      showAlert('Erro ao remover produto', 'error');
    }
  };

  const handleWhatsAppOrder = async (product, observacoes = '') => {
    try {
      // Build query parameters for the WhatsApp endpoint
      const params = new URLSearchParams({
        product_id: product.id,
        observacoes: observacoes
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

  // Filter products
  const filteredProducts = products.filter(product => {
    const matchesSearch = product.nome.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = !selectedCategory || product.categoria === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Get unique categories
  const categories = [...new Set(products.map(p => p.categoria))];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 to-teal-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto mb-4"></div>
          <p className="text-emerald-600 font-medium">Carregando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-teal-100">
      {/* Header */}
      <header className="bg-white border-b border-emerald-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="bg-emerald-600 rounded-lg p-2">
                <Store className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">
                  {store.nome || 'Vitrine Express'}
                </h1>
                <p className="text-sm text-gray-500">
                  {store.descricao || 'Catálogo Virtual'}
                </p>
              </div>
            </div>
            
            <nav className="flex items-center space-x-4">
              <Button
                variant={currentView === 'catalogo' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setCurrentView('catalogo')}
                className="flex items-center space-x-2"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>Catálogo</span>
              </Button>
              <Button
                variant={currentView === 'admin' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setCurrentView('admin')}
                className="flex items-center space-x-2"
              >
                <Settings className="h-4 w-4" />
                <span>Admin</span>
              </Button>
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

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {currentView === 'catalogo' ? (
          <div>
            {/* Store Info */}
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-gray-900 mb-2">
                {store.nome || 'Vitrine Express'}
              </h2>
              <p className="text-gray-600 mb-4">
                {store.descricao || 'Catálogo de produtos'}
              </p>
              
              <div className="flex justify-center items-center space-x-6 text-sm text-gray-500">
                <div className="flex items-center space-x-2">
                  <Phone className="h-4 w-4" />
                  <span>WhatsApp: +55 {store.whatsapp || '69993882222'}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Clock className="h-4 w-4" />
                  <span>{store.horario_funcionamento || 'Segunda a Sexta: 8h às 18h'}</span>
                </div>
              </div>
            </div>

            {/* Search and Filter */}
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Buscar produtos..."
                  className="pl-9"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              
              <select 
                className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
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
            {filteredProducts.length === 0 ? (
              <div className="text-center py-12">
                <ShoppingBag className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-500 mb-2">
                  Nenhum produto encontrado
                </h3>
                <p className="text-gray-400">
                  {searchTerm || selectedCategory ? 'Tente ajustar os filtros' : 'Produtos serão exibidos aqui'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {filteredProducts.map((product) => (
                  <Card key={product.id} className="hover:shadow-lg transition-shadow duration-200">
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
                    </CardHeader>
                    
                    <CardContent>
                      <div className="flex justify-between items-center">
                        <div className="text-2xl font-bold text-emerald-600">
                          R$ {product.preco?.toFixed(2)}
                        </div>
                        <Button 
                          className="bg-green-600 hover:bg-green-700"
                          onClick={() => handleWhatsAppOrder(product)}
                        >
                          <MessageCircle className="h-4 w-4 mr-2" />
                          Pedir no WhatsApp
                        </Button>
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
            </div>

            <Tabs defaultValue="produtos" className="space-y-6">
              <TabsList>
                <TabsTrigger value="produtos">Produtos</TabsTrigger>
                <TabsTrigger value="configuracao">Configuração da Loja</TabsTrigger>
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
                          <Label htmlFor="imagem_url">URL da Imagem</Label>
                          <Input
                            id="imagem_url"
                            type="url"
                            value={productForm.imagem_url}
                            onChange={(e) => setProductForm({...productForm, imagem_url: e.target.value})}
                            placeholder="https://exemplo.com/imagem.jpg"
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
                            <div className="flex-1">
                              <div className="flex items-center space-x-3">
                                <h3 className="font-medium">{product.nome}</h3>
                                <Badge variant="outline">{product.categoria}</Badge>
                              </div>
                              <p className="text-sm text-gray-500 mt-1">{product.descricao}</p>
                              <p className="text-lg font-bold text-emerald-600 mt-1">
                                R$ {product.preco?.toFixed(2)}
                              </p>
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

              <TabsContent value="configuracao">
                <Card>
                  <CardHeader>
                    <CardTitle>Configurações da Loja</CardTitle>
                    <CardDescription>
                      Personalize as informações da sua loja
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <Label>Nome da Loja</Label>
                        <Input value={store.nome || ''} placeholder="Nome da sua loja" />
                      </div>
                      <div>
                        <Label>Descrição</Label>
                        <Input value={store.descricao || ''} placeholder="Descrição da sua loja" />
                      </div>
                      <div>
                        <Label>WhatsApp</Label>
                        <Input value={store.whatsapp || ''} placeholder="69993882222" />
                      </div>
                      <div>
                        <Label>Horário de Funcionamento</Label>
                        <Input 
                          value={store.horario_funcionamento || ''} 
                          placeholder="Segunda a Sexta: 8h às 18h" 
                        />
                      </div>
                      <Button disabled className="w-full">
                        Salvar Configurações
                        <span className="ml-2 text-xs">(Em desenvolvimento)</span>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {store.nome || 'Vitrine Express'}
            </h3>
            <p className="text-gray-600 mb-4">
              {store.descricao || 'Catálogo Virtual com Pedidos via WhatsApp'}
            </p>
            <div className="flex justify-center items-center space-x-6 text-sm text-gray-500">
              <div className="flex items-center space-x-2">
                <MessageCircle className="h-4 w-4" />
                <span>WhatsApp: +55 {store.whatsapp || '69993882222'}</span>
              </div>
              <div className="flex items-center space-x-2">
                <Clock className="h-4 w-4" />
                <span>{store.horario_funcionamento || 'Segunda a Sexta: 8h às 18h'}</span>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;