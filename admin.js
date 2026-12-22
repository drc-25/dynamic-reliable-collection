import { supabase } from './supabase.js';

const $ = (id) => document.getElementById(id);

const loginPanel = $('login-panel');
const dashboard = $('dashboard');
const loginMessage = $('login-message');
const productMessage = $('product-message');
const listMessage = $('list-message');

function showMessage(element, message, error = false) {
  element.textContent = message;
  element.style.color = error ? '#b42318' : '#16803c';
}

function showDashboard(signedIn) {
  loginPanel.classList.toggle('hidden', signedIn);
  dashboard.classList.toggle('hidden', !signedIn);
  if (signedIn) loadProducts();
}

async function loadProducts() {
  $('product-list').replaceChildren();
  showMessage(listMessage, 'Loading products...');

  const { data, error } = await supabase
    .from('products')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    showMessage(listMessage, error.message, true);
    return;
  }

  if (!data.length) {
    showMessage(listMessage, 'No products added yet.');
    return;
  }

  showMessage(listMessage, `${data.length} products found.`);

  for (const product of data) {
    const row = document.createElement('div');
    row.className = 'product';

    const img = document.createElement('img');
    img.alt = product.name;
    img.src = product.image_urls?.[0] || product.image_url || '';

    const info = document.createElement('div');
    info.className = 'product-info';

    const name = document.createElement('strong');
    name.textContent = product.name;

    const details = document.createElement('p');
    details.textContent =
      `${product.category} | £${Number(product.price).toFixed(2)} | ` +
      `Sizes: ${(product.sizes || []).join(', ') || 'Not specified'}`;

    const photoCount = document.createElement('p');
    const images = product.image_urls?.length || 1;
    photoCount.textContent = `${images} product photo(s)`;

    const status = document.createElement('p');
    status.textContent = product.in_stock ? 'In stock' : 'Sold out';

    info.append(name, details, photoCount, status);

    const stockButton = document.createElement('button');
    stockButton.type = 'button';
    stockButton.className = 'secondary';
    stockButton.textContent = product.in_stock ? 'Mark sold out' : 'Restock';
    stockButton.addEventListener('click', () => toggleStock(product));

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'delete';
    deleteButton.textContent = 'Delete';
    deleteButton.addEventListener('click', () => deleteProduct(product));

    row.append(img, info, stockButton, deleteButton);
    $('product-list').append(row);
  }
}

async function toggleStock(product) {
  const { error } = await supabase
    .from('products')
    .update({ in_stock: !product.in_stock })
    .eq('id', product.id);

  if (error) {
    showMessage(listMessage, error.message, true);
    return;
  }

  await loadProducts();
}

async function deleteProduct(product) {
  if (!confirm(`Delete "${product.name}" permanently?`)) return;

  const { error } = await supabase
    .from('products')
    .delete()
    .eq('id', product.id);

  if (error) {
    showMessage(listMessage, error.message, true);
    return;
  }

  const paths = [
    ...(product.image_paths || []),
    ...(product.image_path ? [product.image_path] : [])
  ];

  const uniquePaths = [...new Set(paths)];

  if (uniquePaths.length) {
    const { error: imageError } = await supabase
      .storage
      .from('product-images')
      .remove(uniquePaths);

    if (imageError) {
      showMessage(
        listMessage,
        'Product deleted, but some pictures could not be deleted: ' +
        imageError.message,
        true
      );
      await loadProducts();
      return;
    }
  }

  await loadProducts();
}

$('login-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  showMessage(loginMessage, 'Signing in...');

  const email = $('email').value.trim();
  const password = $('password').value;

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    showMessage(loginMessage, error.message, true);
    return;
  }

  $('password').value = '';
  showDashboard(true);
});

$('product-form').addEventListener('submit', async (event) => {
  event.preventDefault();

  const button = $('add-button');
  button.disabled = true;
  showMessage(productMessage, 'Uploading product photographs...');

  const uploadedPaths = [];

  try {
    const files = Array.from($('photo').files);

    if (files.length < 1 || files.length > 3) {
      throw new Error('Please select between 1 and 3 photographs.');
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

    for (const file of files) {
      if (!allowedTypes.includes(file.type)) {
        throw new Error('Please use JPG, PNG or WebP photographs.');
      }

      if (file.size > 5 * 1024 * 1024) {
        throw new Error(`${file.name} is larger than 5 MB.`);
      }
    }

    const imageUrls = [];

    for (const file of files) {
      const fileExtension = file.name.split('.').pop().toLowerCase();

      const safeExtension = ['jpg', 'jpeg', 'png', 'webp']
        .includes(fileExtension) ? fileExtension : 'jpg';

      const uploadedPath =
        `${crypto.randomUUID()}.${safeExtension}`;

      const { error: uploadError } = await supabase
        .storage
        .from('product-images')
        .upload(uploadedPath, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) throw uploadError;

      uploadedPaths.push(uploadedPath);

      const { data: imageData } = supabase
        .storage
        .from('product-images')
        .getPublicUrl(uploadedPath);

      imageUrls.push(imageData.publicUrl);
    }

    const sizes = $('sizes').value
      .split(',')
      .map(size => size.trim())
      .filter(Boolean);

    const product = {
      name: $('name').value.trim(),
      category: $('category').value,
      price: Number($('price').value),
      sizes,
      description: $('description').value.trim(),

      // Keep existing columns working
      image_url: imageUrls[0],
      image_path: uploadedPaths[0],

      // New multiple-image columns
      image_urls: imageUrls,
      image_paths: uploadedPaths,

      in_stock: true
    };

    const { error: insertError } = await supabase
      .from('products')
      .insert(product);

    if (insertError) throw insertError;

    $('product-form').reset();

    showMessage(
      productMessage,
      `Product added successfully with ${files.length} photograph(s)!`
    );

    await loadProducts();

  } catch (error) {
    if (uploadedPaths.length) {
      await supabase.storage
        .from('product-images')
        .remove(uploadedPaths);
    }

    showMessage(productMessage, error.message, true);

  } finally {
    button.disabled = false;
  }
});

$('refresh-button').addEventListener('click', loadProducts);

$('logout-button').addEventListener('click', async () => {
  await supabase.auth.signOut();
  showDashboard(false);
  showMessage(loginMessage, 'You have logged out.');
});

supabase.auth.onAuthStateChange((event, session) => {
  if (event === 'SIGNED_IN') {
    showDashboard(true);
  }

  if (event === 'SIGNED_OUT') {
    showDashboard(false);
  }
});

const { data: { session } } = await supabase.auth.getSession();
showDashboard(Boolean(session));
