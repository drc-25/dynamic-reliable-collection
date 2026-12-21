
import { supabase } from './supabase.js';

const productArea = document.querySelector('.empty');

async function loadShopProducts() {
  productArea.textContent = 'Loading our latest collection...';

  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('in_stock', true)
    .order('created_at', { ascending: false });

  if (error) {
    productArea.textContent = 'Sorry, products could not be loaded. Please try again later.';
    return;
  }

  if (!data.length) {
    productArea.textContent = 'New arrivals coming soon. Please check back!';
    return;
  }

  productArea.className = 'product-grid';
  productArea.replaceChildren();

  for (const product of data) {
    const card = document.createElement('article');
    card.className = 'shop-card';

    const image = document.createElement('img');
    image.src = product.image_url;
    image.alt = product.name;
    image.loading = 'lazy';

    const details = document.createElement('div');
    details.className = 'shop-details';

    const name = document.createElement('h3');
    name.textContent = product.name;

    const category = document.createElement('p');
    category.textContent = product.category;

    const price = document.createElement('strong');
    price.textContent = `£${Number(product.price).toFixed(2)}`;

    const sizes = document.createElement('p');
    sizes.textContent = 'Sizes: ' +
      ((product.sizes || []).join(', ') || 'Please enquire');

    const description = document.createElement('p');
    description.textContent = product.description || '';

    const order = document.createElement('a');
    const message = `Hello Dynamic Reliable Collections, I'm interested in ${product.name} priced at £${Number(product.price).toFixed(2)}. Please let me know if it is available.`;

    order.href = `https://wa.me/447405231922?text=${encodeURIComponent(message)}`;
    order.target = '_blank';
    order.rel = 'noopener noreferrer';
    order.className = 'order-button';
    order.textContent = 'Order on WhatsApp';

    details.append(name, category, price, sizes, description, order);
    card.append(image, details);
    productArea.append(card);
  }
}

loadShopProducts();
