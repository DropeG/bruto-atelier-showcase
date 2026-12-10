#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const lines = fs.readFileSync(filePath, 'utf8').split('\n');
  const result = {};
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#') || !line.includes('=')) continue;
    const eqIndex = line.indexOf('=');
    const key = line.slice(0, eqIndex).trim();
    const value = line.slice(eqIndex + 1).trim().replace(/^['"]|['"]$/g, '');
    result[key] = value;
  }
  return result;
}

const env = {
  ...loadEnvFile(path.resolve(process.cwd(), '.env.local')),
  ...process.env,
};

const STORE_DOMAIN = env.SHOPIFY_STORE_DOMAIN || env.VITE_SHOPIFY_STORE_DOMAIN || '';
const ADMIN_TOKEN = env.SHOPIFY_ADMIN_TOKEN || '';
const STOREFRONT_TOKEN = env.VITE_SHOPIFY_STOREFRONT_TOKEN || '';
const API_VERSION = env.SHOPIFY_API_VERSION || env.VITE_SHOPIFY_API_VERSION || '2024-07';

if (!STORE_DOMAIN || !ADMIN_TOKEN) {
  console.error('Faltan SHOPIFY_STORE_DOMAIN / VITE_SHOPIFY_STORE_DOMAIN o SHOPIFY_ADMIN_TOKEN en .env.local');
  process.exit(1);
}

const TARGET_CATALOG = [
  {
    handle: 'set-wachi',
    optionName: 'Medida',
    variants: [
      { value: 'Compacto — Mesa 140-156 + banquetas 130', price: '3520000' },
      { value: 'Medio — Mesa 157-189 + banquetas 150', price: '3790000' },
      { value: 'Grande — Mesa 190-220 + banquetas 160', price: '4150000' },
    ],
  },
  {
    handle: 'mesa-wachi',
    optionName: 'Medida',
    variants: [
      { value: 'Largo entre 140-156 cm Ancho entre 80-120 cm', price: '2190000' },
      { value: 'Largo entre 157-189 cm Ancho entre 80-120 cm', price: '2390000' },
      { value: 'Largo entre 190-220 cm Ancho entre 80-120 cm', price: '2690000' },
    ],
  },
  {
    handle: 'silla-wachi',
    optionName: null,
    variants: [{ value: 'Default Title', price: '270000' }],
  },
  {
    handle: 'banqueta-wachi',
    optionName: 'Medida',
    variants: [
      { value: '130 X 45 X 45', price: '590000' },
      { value: '150 X 45 X 45', price: '640000' },
      { value: '160 X 45 X 45', price: '690000' },
    ],
  },
];

async function adminGraphQL(query, variables = {}) {
  const response = await fetch(`https://${STORE_DOMAIN}/admin/api/${API_VERSION}/graphql.json`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': ADMIN_TOKEN,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!response.ok) {
    throw new Error(`Shopify Admin HTTP ${response.status}: ${await response.text()}`);
  }

  const json = await response.json();
  if (json.errors?.length) {
    throw new Error(`Shopify Admin GraphQL error: ${JSON.stringify(json.errors)}`);
  }
  return json.data;
}

async function storefrontGraphQL(query, variables = {}) {
  const response = await fetch(`https://${STORE_DOMAIN}/api/${API_VERSION}/graphql.json`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Storefront-Access-Token': STOREFRONT_TOKEN,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!response.ok) {
    throw new Error(`Shopify Storefront HTTP ${response.status}: ${await response.text()}`);
  }

  const json = await response.json();
  if (json.errors?.length) {
    throw new Error(`Shopify Storefront GraphQL error: ${JSON.stringify(json.errors)}`);
  }
  return json.data;
}

const GET_PRODUCT_BY_HANDLE = `
  query GetProductByHandle($handle: String!) {
    productByHandle(handle: $handle) {
      id
      handle
      title
      options {
        id
        name
        values
      }
      variants(first: 50) {
        edges {
          node {
            id
            title
            price
            selectedOptions {
              name
              value
            }
          }
        }
      }
    }
  }
`;

const PRODUCT_OPTIONS_CREATE = `
  mutation CreateProductOptions($productId: ID!, $options: [OptionCreateInput!]!, $variantStrategy: ProductOptionCreateVariantStrategy) {
    productOptionsCreate(productId: $productId, options: $options, variantStrategy: $variantStrategy) {
      product {
        id
        handle
        options { id name values }
        variants(first: 50) {
          edges {
            node {
              id
              title
              price
              selectedOptions { name value }
            }
          }
        }
      }
      userErrors {
        field
        message
        code
      }
    }
  }
`;

const PRODUCT_VARIANTS_BULK_CREATE = `
  mutation CreateProductVariants($productId: ID!, $variants: [ProductVariantsBulkInput!]!) {
    productVariantsBulkCreate(productId: $productId, variants: $variants) {
      productVariants {
        id
        title
        price
        selectedOptions { name value }
      }
      userErrors {
        field
        message
        code
      }
    }
  }
`;

const PRODUCT_VARIANTS_BULK_UPDATE = `
  mutation UpdateProductVariants($productId: ID!, $variants: [ProductVariantsBulkInput!]!) {
    productVariantsBulkUpdate(productId: $productId, variants: $variants) {
      productVariants {
        id
        title
        price
        selectedOptions { name value }
      }
      userErrors {
        field
        message
        code
      }
    }
  }
`;

function isDefaultOnlyProduct(product) {
  return (
    product.options.length === 1 &&
    product.options[0].name === 'Title' &&
    product.options[0].values.length === 1 &&
    product.options[0].values[0] === 'Default Title'
  );
}

async function syncProduct(target) {
  const { productByHandle: initialProduct } = await adminGraphQL(GET_PRODUCT_BY_HANDLE, {
    handle: target.handle,
  });

  if (!initialProduct) {
    throw new Error(`No se encontró el producto '${target.handle}' en Shopify.`);
  }

  let product = initialProduct;
  let variants = product.variants.edges.map((edge) => edge.node);

  if (target.optionName) {
    if (isDefaultOnlyProduct(product)) {
      console.log(`→ Creando opción "${target.optionName}" y variantes en ${target.handle}...`);
      const created = await adminGraphQL(PRODUCT_OPTIONS_CREATE, {
        productId: product.id,
        options: [
          {
            name: target.optionName,
            values: target.variants.map((v) => ({ name: v.value })),
          },
        ],
        variantStrategy: 'CREATE',
      });

      const errors = created.productOptionsCreate?.userErrors ?? [];
      if (errors.length > 0) {
        throw new Error(`productOptionsCreate(${target.handle}): ${JSON.stringify(errors)}`);
      }

      product = created.productOptionsCreate.product;
      variants = product.variants.edges.map((edge) => edge.node);
    } else {
      const existingByTitle = new Map(variants.map((v) => [v.title, v]));
      const missingVariants = target.variants.filter((v) => !existingByTitle.has(v.value));

      if (missingVariants.length > 0) {
        console.log(`→ Creando ${missingVariants.length} variantes faltantes en ${target.handle}...`);
        const bulkCreated = await adminGraphQL(PRODUCT_VARIANTS_BULK_CREATE, {
          productId: product.id,
          variants: missingVariants.map((v) => ({
            optionValues: [{ optionName: target.optionName, name: v.value }],
            price: v.price,
            inventoryPolicy: 'CONTINUE',
          })),
        });

        const errors = bulkCreated.productVariantsBulkCreate?.userErrors ?? [];
        if (errors.length > 0) {
          throw new Error(`productVariantsBulkCreate(${target.handle}): ${JSON.stringify(errors)}`);
        }

        const refreshed = await adminGraphQL(GET_PRODUCT_BY_HANDLE, { handle: target.handle });
        variants = refreshed.productByHandle.variants.edges.map((edge) => edge.node);
      }
    }
  }

  const updates = [];
  for (const desired of target.variants) {
    const match = variants.find((v) =>
      target.optionName
        ? v.title === desired.value ||
          v.selectedOptions.some((opt) => opt.value === desired.value)
        : true,
    );
    if (!match) {
      throw new Error(`No se encontró la variante "${desired.value}" en ${target.handle}`);
    }
    updates.push({
      id: match.id,
      price: desired.price,
      inventoryPolicy: 'CONTINUE',
    });
  }

  console.log(`→ Actualizando precios (${updates.length} variante/s) en ${target.handle}...`);
  const updated = await adminGraphQL(PRODUCT_VARIANTS_BULK_UPDATE, {
    productId: product.id,
    variants: updates,
  });

  const updateErrors = updated.productVariantsBulkUpdate?.userErrors ?? [];
  if (updateErrors.length > 0) {
    throw new Error(`productVariantsBulkUpdate(${target.handle}): ${JSON.stringify(updateErrors)}`);
  }

  const finalVariants = updated.productVariantsBulkUpdate?.productVariants ?? [];
  for (const v of finalVariants) {
    console.log(`   ✓ ${target.handle} · ${v.title} → $${Number(v.price).toLocaleString('es-CL')} CLP`);
  }
}

async function verifyStorefront() {
  if (!STOREFRONT_TOKEN) {
    console.log('\n(Omitiendo verificación Storefront: falta VITE_SHOPIFY_STOREFRONT_TOKEN)');
    return;
  }

  console.log('\nVerificando colección "wachi" en Storefront API...');
  const data = await storefrontGraphQL(`
    query VerifyWachiCollection {
      collection(handle: "wachi") {
        title
        products(first: 20) {
          edges {
            node {
              handle
              title
              priceRange {
                minVariantPrice { amount currencyCode }
                maxVariantPrice { amount currencyCode }
              }
              variants(first: 20) {
                edges {
                  node {
                    title
                    availableForSale
                    price { amount currencyCode }
                  }
                }
              }
            }
          }
        }
      }
    }
  `);

  const products = data.collection?.products?.edges?.map((e) => e.node) ?? [];
  for (const product of products) {
    console.log(`\n• ${product.title} (${product.handle})`);
    for (const { node: variant } of product.variants.edges) {
      console.log(
        `  - ${variant.title}: $${Number(variant.price.amount).toLocaleString('es-CL')} ${variant.price.currencyCode} (available: ${variant.availableForSale})`,
      );
    }
  }
}

async function main() {
  console.log(`Sincronizando catálogo WACHI en ${STORE_DOMAIN} (API ${API_VERSION})...\n`);
  for (const target of TARGET_CATALOG) {
    await syncProduct(target);
  }
  await verifyStorefront();
  console.log('\n✓ Sincronización WACHI completada.');
}

main().catch((error) => {
  console.error('\n✗ Error sincronizando WACHI:', error.message);
  process.exit(1);
});
