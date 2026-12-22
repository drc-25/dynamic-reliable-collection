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
    productArea.textContent =
      'Sorry, products could not be loaded. Please try again later.';
    return;
  }

  if (!data.length) {
    productArea.textContent =
      'New arrivals coming soon. Please check back!';
    return;
  }

  productArea.className = 'product-grid';
  productArea.replaceChildren();

  for (const product of data) {
    const card = document.createElement('article');
    card.className = 'shop-card';

    // Support both new multiple-image products and old products
    const images = product.image_urls?.length
      ? product.image_urls
      : (product.image_url ? [product.image_url] : []);

    // Main product image
    const image = document.createElement('img');
    image.src = images[0] || '';
    image.alt = product.name;
    image.loading = 'lazy';

    card.append(image);

    // Create clickable image thumbnails
    if (images.length > 1) {
      const thumbnails = document.createElement('div');
      thumbnails.style.display = 'flex';
      thumbnails.style.gap = '8px';
      thumbnails.style.margin = '10px 0';
      thumbnails.style.flexWrap = 'wrap';

      images.forEach((url, index) => {
        const thumbnail = document.createElement('button');
        thumbnail.type = 'button';
        thumbnail.style.padding = '2px';
        thumbnail.style.border = index === 0
          ? '2px solid #222'
          : '2px solid #ddd';
        thumbnail.style.borderRadius = '5px';
        thumbnail.style.background = '#fff';
        thumbnail.style.cursor = 'pointer';

        thumbnail.setAttribute(
          'aria-label',
          `View product photograph ${index + 1}`
        );

        thumbnail.setAttribute(
          'aria-pressed',
          index === 0 ? 'true' : 'false'
        );

        const thumbImage = document.createElement('img');
        thumbImage.src = url;
        thumbImage.alt = `${product.name} photograph ${index + 1}`;
        thumbImage.loading = 'lazy';
        thumbImage.style.width = '60px';
        thumbImage.style.height = '65px';
        thumbImage.style.objectFit = 'cover';
        thumbImage.style.display = 'block';

        thumbnail.append(thumbImage);

        thumbnail.addEventListener('click', () => {
          image.src = url;
          image.alt = `${product.name} - photograph ${index + 1}`;

          thumbnails.querySelectorAll('button').forEach(button => {
            button.style.border = '2px solid #ddd';
            button.setAttribute('aria-pressed', 'false');
          });

          thumbnail.style.border = '2px solid #222';
          thumbnail.setAttribute('aria-pressed', 'true');
        });

        thumbnails.append(thumbnail);
      });

      card.append(thumbnails);
    }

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

    const message =
      `Hello Dynamic Reliable Collections, I'm interested in ` +
      `${product.name} priced at £${Number(product.price).toFixed(2)}. ` +
      `Please let me know if it is available.`;

    order.href =
      `https://wa.me/447405231922?text=${encodeURIComponent(message)}`;

    order.target = '_blank';
    order.rel = 'noopener noreferrer';
    order.className = 'order-button';
    order.textContent = 'Order on WhatsApp';

    details.append(
      name,
      category,
      price,
      sizes,
      description,
      order
    );

    card.append(details);
    productArea.append(card);
  }
}

loadShopProducts();
