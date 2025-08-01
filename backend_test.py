import requests
import sys
import json
from datetime import datetime
import uuid

class CatalogoVirtualAPITester:
    def __init__(self, base_url="https://0211e7de-76a7-4ab8-ac44-4f17817c3283.preview.emergentagent.com"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.created_product_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        if headers is None:
            headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    print(f"   Response: {json.dumps(response_data, indent=2, ensure_ascii=False)}")
                    return True, response_data
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error: {json.dumps(error_data, indent=2, ensure_ascii=False)}")
                except:
                    print(f"   Error: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test root endpoint"""
        return self.run_test("Root Endpoint", "GET", "", 200)

    def test_get_products_empty(self):
        """Test getting products when empty"""
        return self.run_test("Get Products (Empty)", "GET", "api/products", 200)

    def test_get_store_info(self):
        """Test getting store information"""
        return self.run_test("Get Store Info", "GET", "api/store", 200)

    def test_create_product(self):
        """Test creating a new product"""
        test_product = {
            "nome": "Pizza Margherita Teste",
            "descricao": "Pizza tradicional com molho de tomate, mussarela e manjericão",
            "preco": 35.90,
            "categoria": "Pizzas",
            "imagem_url": "https://example.com/pizza.jpg",
            "ativo": True
        }
        
        success, response = self.run_test(
            "Create Product", 
            "POST", 
            "api/products", 
            200, 
            data=test_product
        )
        
        if success and 'product' in response:
            self.created_product_id = response['product'].get('id')
            print(f"   Created product ID: {self.created_product_id}")
        
        return success, response

    def test_get_products_with_data(self):
        """Test getting products after creating one"""
        success, response = self.run_test("Get Products (With Data)", "GET", "api/products", 200)
        
        if success and 'products' in response:
            products = response['products']
            print(f"   Found {len(products)} products")
            if len(products) > 0:
                print(f"   First product: {products[0]['nome']}")
        
        return success, response

    def test_update_product(self):
        """Test updating a product"""
        if not self.created_product_id:
            print("❌ Skipping update test - no product ID available")
            return False, {}
        
        updated_product = {
            "nome": "Pizza Margherita Teste (Atualizada)",
            "descricao": "Pizza tradicional atualizada com molho de tomate, mussarela e manjericão fresco",
            "preco": 39.90,
            "categoria": "Pizzas Premium",
            "imagem_url": "https://example.com/pizza-updated.jpg",
            "ativo": True
        }
        
        return self.run_test(
            "Update Product", 
            "PUT", 
            f"api/products/{self.created_product_id}", 
            200, 
            data=updated_product
        )

    def test_whatsapp_order(self):
        """Test WhatsApp order generation"""
        if not self.created_product_id:
            print("❌ Skipping WhatsApp test - no product ID available")
            return False, {}
        
        order_data = {
            "product_id": self.created_product_id,
            "observacoes": "Sem cebola, por favor"
        }
        
        success, response = self.run_test(
            "Generate WhatsApp Order", 
            "POST", 
            "api/whatsapp/order", 
            200, 
            data=order_data
        )
        
        if success and 'whatsapp_url' in response:
            whatsapp_url = response['whatsapp_url']
            print(f"   WhatsApp URL: {whatsapp_url}")
            
            # Validate WhatsApp URL format
            expected_number = "5569993882222"
            if expected_number in whatsapp_url and "wa.me" in whatsapp_url:
                print("✅ WhatsApp URL format is correct")
            else:
                print("❌ WhatsApp URL format is incorrect")
        
        return success, response

    def test_delete_product(self):
        """Test deleting a product (soft delete)"""
        if not self.created_product_id:
            print("❌ Skipping delete test - no product ID available")
            return False, {}
        
        return self.run_test(
            "Delete Product", 
            "DELETE", 
            f"api/products/{self.created_product_id}", 
            200
        )

    def test_get_products_after_delete(self):
        """Test getting products after deletion (should be empty again)"""
        success, response = self.run_test("Get Products (After Delete)", "GET", "api/products", 200)
        
        if success and 'products' in response:
            products = response['products']
            print(f"   Found {len(products)} active products after deletion")
        
        return success, response

def main():
    print("🚀 Iniciando testes da API do Catálogo Virtual")
    print("=" * 60)
    
    tester = CatalogoVirtualAPITester()
    
    # Run all tests in sequence
    test_methods = [
        tester.test_root_endpoint,
        tester.test_get_products_empty,
        tester.test_get_store_info,
        tester.test_create_product,
        tester.test_get_products_with_data,
        tester.test_update_product,
        tester.test_whatsapp_order,
        tester.test_delete_product,
        tester.test_get_products_after_delete
    ]
    
    for test_method in test_methods:
        try:
            test_method()
        except Exception as e:
            print(f"❌ Test failed with exception: {str(e)}")
    
    # Print final results
    print("\n" + "=" * 60)
    print(f"📊 RESULTADOS FINAIS:")
    print(f"   Testes executados: {tester.tests_run}")
    print(f"   Testes aprovados: {tester.tests_passed}")
    print(f"   Taxa de sucesso: {(tester.tests_passed/tester.tests_run*100):.1f}%")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 Todos os testes passaram! API funcionando corretamente.")
        return 0
    else:
        print("⚠️  Alguns testes falharam. Verifique os logs acima.")
        return 1

if __name__ == "__main__":
    sys.exit(main())