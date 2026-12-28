# Shopify MCP Server

MCP Server for Shopify API, enabling interaction with store data through GraphQL API. This server provides tools for managing products, customers, orders, and more.

**📦 Package Name: `@kisasa/shopify-mcp`**
**🚀 Command: `shopify-mcp` (NOT `shopify-mcp-server`)**

> Built on [lucasjahn/shopify-mcp](https://github.com/lucasjahn/shopify-mcp), itself a fork of [GeLi2001/shopify-mcp](https://github.com/GeLi2001/shopify-mcp). See [Credits](#credits).

## Features

- **Product Management**: Full CRUD for products, variants, and options, including variant images and inventory policy (8 tools)
- **Product Media**: Attach images to products by URL and check processing status (2 tools)
- **Sales Channel Publishing**: List sales channels and publish or unpublish products on them (4 tools)
- **Customer Management**: Full CRUD, merge, and address management (7 tools)
- **Order Management**: Smart lookup, cancel, close/open, mark as paid, fulfillment, refunds, draft orders (11 tools)
- **Metafield Management**: Get, set, and delete metafields on any resource, and create or update their definitions (5 tools)
- **Collection Management**: Create, update, and publish collections, filled by tags or hand-picked products (6 tools)
- **Online Store Content**: Pages, navigation menus, URL redirects, image uploads, and read-only access to theme files (13 tools)
- **Configuration & Discovery**: Shop info, metafield definitions, locations, markets (4 tools)
- **Inventory & Pricing**: Set quantities and unit costs, view levels/items, price lists, detailed variants (6 tools)
- **Tag Management**: Add/remove tags on any taggable resource, including bulk operations (2 tools)
- **Enhanced Order Tools**: Transactions, fulfillment orders, refund details (3 tools)
- **Field Selection**: All GET tools support a `fields` parameter to fetch only the data you need
- **Count-Only Mode**: List tools support `countOnly` to get result counts without fetching data
- **Pagination & Sorting**: Cursor-based pagination and sort keys on all list queries
- **Advanced Filtering**: Pass-through Shopify query syntax for all list endpoints
- **GraphQL Integration**: Direct integration with Shopify's GraphQL Admin API (2026-10)
- **Comprehensive Error Handling**: Clear error messages for API and authentication issues

## Prerequisites

1. Node.js (version 18 or higher)
2. A Shopify store with a custom app (see setup instructions below)

## Setup

### Authentication

This server supports two authentication methods:

#### Option 1: Client Credentials (Dev Dashboard apps, January 2026+)

As of January 1, 2026, new Shopify apps are created in the **Dev Dashboard** and use OAuth client credentials instead of static access tokens.

1. From your Shopify admin, go to **Settings** > **Apps and sales channels**
2. Click **Develop apps** > **Build app in dev dashboard**
3. Create a new app and configure **Admin API scopes**. The core scopes are:
   - `read_products`, `write_products`
   - `read_customers`, `write_customers`
   - `read_orders`, `write_orders`

   Some tools need additional scopes. Add only the ones for features you use:

   | Scopes | Needed for |
   |--------|-----------|
   | `read_all_orders` | Orders older than 60 days (otherwise order tools only see recent orders) |
   | `read_inventory`, `write_inventory` | `get-inventory-levels`, `inventory-set-quantities`, `update-inventory-item` |
   | `read_locations` | `get-locations`, `get-inventory-levels` |
   | `read_markets` | `get-markets` |
   | `read_draft_orders`, `write_draft_orders` | `create-draft-order`, `complete-draft-order` |
   | `read_merchant_managed_fulfillment_orders`, `write_merchant_managed_fulfillment_orders` | `get-fulfillment-orders`, `create-fulfillment` |
   | `read_publications`, `write_publications` | `get-publications`, `get-product-publications`, `publish-product`, `unpublish-product`, `publish-collection`, `unpublish-collection` |
   | `read_content`, `write_content` | `get-pages`, `get-page-by-id`, `create-page`, `update-page` |
   | `read_online_store_navigation`, `write_online_store_navigation` | `get-menus`, `create-menu`, `update-menu`, `get-redirects`, `create-redirect` |
   | `read_files`, `write_files` | `get-files`, `upload-files` |
   | `read_themes` | `get-themes`, `get-theme-files` |

   For every tool, the full list is:
   ```
   read_products,write_products,read_customers,write_customers,read_orders,write_orders,read_all_orders,read_inventory,write_inventory,read_locations,read_markets,read_draft_orders,write_draft_orders,read_merchant_managed_fulfillment_orders,write_merchant_managed_fulfillment_orders,read_publications,write_publications,read_content,write_content,read_online_store_navigation,write_online_store_navigation,read_files,write_files,read_themes
   ```

   After changing scopes, release a new app version, approve it on the store, and restart the MCP server so it fetches a token with the new scopes.
4. Install the app on your store
5. Copy your **Client ID** and **Client Secret** from the app's API credentials

The server will automatically exchange these for an access token and refresh it before it expires (tokens are valid for ~24 hours).

#### Option 2: Static Access Token (legacy apps)

If you have an existing custom app with a static `shpat_` access token, you can still use it directly.

### Usage with Claude Desktop

**Client Credentials (recommended):**

```json
{
  "mcpServers": {
    "shopify": {
      "command": "npx",
      "args": [
        "@kisasa/shopify-mcp",
        "--clientId",
        "<YOUR_CLIENT_ID>",
        "--clientSecret",
        "<YOUR_CLIENT_SECRET>",
        "--domain",
        "<YOUR_SHOP>.myshopify.com"
      ]
    }
  }
}
```

**Client Credentials via environment variables** (keeps secrets out of the command line):

```json
{
  "mcpServers": {
    "shopify": {
      "command": "npx",
      "args": ["-y", "@kisasa/shopify-mcp"],
      "env": {
        "MYSHOPIFY_DOMAIN": "<YOUR_SHOP>.myshopify.com",
        "SHOPIFY_CLIENT_ID": "<YOUR_CLIENT_ID>",
        "SHOPIFY_CLIENT_SECRET": "<YOUR_CLIENT_SECRET>"
      }
    }
  }
}
```

To connect more than one store, add one entry per store with a different name (e.g. `"shopify-store-a"`, `"shopify-store-b"`).

**Static Access Token (legacy):**

```json
{
  "mcpServers": {
    "shopify": {
      "command": "npx",
      "args": [
        "@kisasa/shopify-mcp",
        "--accessToken",
        "<YOUR_ACCESS_TOKEN>",
        "--domain",
        "<YOUR_SHOP>.myshopify.com"
      ]
    }
  }
}
```

Locations for the Claude Desktop config file:

- MacOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
- Windows: `%APPDATA%/Claude/claude_desktop_config.json`

### Usage with Claude Code

**Client Credentials:**

```bash
claude mcp add shopify -- npx @kisasa/shopify-mcp \
  --clientId YOUR_CLIENT_ID \
  --clientSecret YOUR_CLIENT_SECRET \
  --domain your-store.myshopify.com
```

**Static Access Token (legacy):**

```bash
claude mcp add shopify -- npx @kisasa/shopify-mcp \
  --accessToken YOUR_ACCESS_TOKEN \
  --domain your-store.myshopify.com
```

### Alternative: Run Locally with Environment Variables

If you prefer to use environment variables instead of command-line arguments:

1. Create a `.env` file with your Shopify credentials:

   **Client Credentials:**
   ```
   SHOPIFY_CLIENT_ID=your_client_id
   SHOPIFY_CLIENT_SECRET=your_client_secret
   MYSHOPIFY_DOMAIN=your-store.myshopify.com
   ```

   **Static Access Token (legacy):**
   ```
   SHOPIFY_ACCESS_TOKEN=your_access_token
   MYSHOPIFY_DOMAIN=your-store.myshopify.com
   ```

2. Run the server with npx:
   ```
   npx @kisasa/shopify-mcp
   ```

### Direct Installation (Optional)

If you want to install the package globally:

```
npm install -g @kisasa/shopify-mcp
```

Then run it:

```
shopify-mcp --clientId=<ID> --clientSecret=<SECRET> --domain=<YOUR_SHOP>.myshopify.com
```

### Additional Options

- `--apiVersion`: Specify the Shopify API version (default: `2026-10`). Can also be set via `SHOPIFY_API_VERSION` environment variable.

**⚠️ Important:** If you see errors about "SHOPIFY_ACCESS_TOKEN environment variable is required" when using command-line arguments, you might have a different package installed. Make sure you're using `@kisasa/shopify-mcp`, not `shopify-mcp-server` or the unscoped `shopify-mcp`.

### Run from a local checkout

To use changes before they are published to npm, build the repository and point your MCP client at the result:

```bash
git clone https://github.com/kisasa/shopify-mcp.git
cd shopify-mcp
npm ci
npm run build
```

Then set `"command": "node"` and `"args": ["/absolute/path/to/shopify-mcp/dist/index.js"]` in the client's config, with the same `env` values as above. After pulling new changes, run `npm ci` and `npm run build` again and restart the client.

### Giving someone else access

The server runs on each person's own computer, so nobody depends on yours being on. Each person needs:

1. [Node.js](https://nodejs.org) 18 or later, and an MCP client such as Claude Desktop.
2. The configuration from [Usage with Claude Desktop](#usage-with-claude-desktop). The `npx` version downloads the published package, so they don't need this repository.
3. Credentials. Create a separate app for each person, following [Authentication](#authentication), so one person's access can be limited or removed without affecting the others. Give each app only the scopes that person needs.

Treat the client secret like a password: send it through a password manager, and never commit it to a repository.

## Available Tools (71)

### Shared Capabilities

The main list tools (`get-products`, `get-customers`, `get-orders`, `get-customer-orders`) support:

- **Cursor-based pagination**: `after` / `before` (cursor strings), with `pageInfo` in the response (`hasNextPage`, `hasPreviousPage`, `startCursor`, `endCursor`)
- **Sorting**: `sortKey` (enum specific to each resource) and `reverse` (boolean)
- **Advanced filtering**: a `query` or `searchQuery` parameter accepting [Shopify query syntax](https://shopify.dev/docs/api/usage/search-syntax) (`get-customer-orders` filters by customer instead)
- **Field selection**: `fields` parameter to fetch only specific fields, reducing response size
- **Count-only mode**: `countOnly` parameter returns `{ count: N }` without fetching any resource data — useful for sizing queries before paginating

`get-collections` supports `query` and `fields` but returns only the first page (`first`, up to 250), with no cursors, sorting, or count-only mode.

The single-resource tools `get-product-by-id`, `get-order-by-id`, `get-customer-by-id`, `get-collection-by-id`, and `get-product-variants-detailed` also accept `fields`. Each tool's description lists the fields it supports.

### Product Management (8 tools)

1. **`get-products`**

   - Get all products or search by title with pagination and sorting
   - Inputs:
     - `searchTitle` (string, optional): Filter products by title (wraps in `title:*...*`)
     - `limit` (number, default: 10): Maximum number of products to return
     - `query` (string, optional): Raw Shopify query string (e.g. `"status:active vendor:Nike tag:sale"`)
     - `sortKey` (string, optional): One of `CREATED_AT`, `ID`, `INVENTORY_TOTAL`, `PRODUCT_TYPE`, `PUBLISHED_AT`, `RELEVANCE`, `TITLE`, `UPDATED_AT`, `VENDOR`
     - `reverse` (boolean, optional): Reverse the sort order
     - `after` / `before` (string, optional): Pagination cursors
     - `fields` (array, optional): Fields to fetch. Available: `id`, `title`, `description`, `handle`, `status`, `createdAt`, `updatedAt`, `totalInventory`, `vendor`, `productType`, `tags`, `mediaCount`, `priceRange`, `media`, `variants` (first 10, with `id`, `title`, `price`, `inventoryQuantity`, `sku`, `barcode`, `inventoryPolicy`)
     - `countOnly` (boolean, optional): Return only `{ count: N }`

2. **`get-product-by-id`**

   - Get a specific product by ID with full details including SEO, options, media, variants, and collections
   - Inputs:
     - `productId` (string, required): Shopify product GID
   - Returns: `productType`, `descriptionHtml`, `seo`, `options` (with `optionValues`), `media` (images), `variants`, `collections`, `tags`, `vendor`, price range, inventory

3. **`create-product`**

   - Create a new product. When using `productOptions`, Shopify registers all option values but only creates one default variant (first value of each option, price $0). Use `manage-product-variants` with `strategy: REMOVE_STANDALONE_VARIANT` afterward to create all real variants with prices.
   - Inputs:
     - `title` (string, required): Title of the product
     - `descriptionHtml` (string, optional): Description with HTML
     - `handle` (string, optional): URL slug. Auto-generated from title if omitted
     - `vendor` (string, optional): Vendor of the product
     - `productType` (string, optional): Type of the product
     - `tags` (array of strings, optional): Product tags
     - `status` (string, optional): `"ACTIVE"`, `"DRAFT"`, `"ARCHIVED"`, or `"UNLISTED"`. Default `"DRAFT"`. Unlisted products can be opened by direct link but are hidden from collections, search, and recommendations
     - `templateSuffix` (string, optional): Theme template for the product page, e.g. `"made-to-order"` for `templates/product.made-to-order.json`
     - `seo` (object, optional): `{ title, description }` for search engines
     - `metafields` (array of objects, optional): Custom metafields (`namespace`, `key`, `value`, `type`)
     - `productOptions` (array of objects, optional): Options to create inline, e.g. `[{ name: "Size", values: [{ name: "S" }, { name: "M" }] }]`. Max 3 options.
     - `collectionsToJoin` (array of strings, optional): Collection GIDs to add the product to

4. **`update-product`**

   - Update an existing product's fields
   - Inputs:
     - `id` (string, required): Shopify product GID
     - `title` (string, optional): New title
     - `descriptionHtml` (string, optional): New description
     - `handle` (string, optional): New URL slug
     - `vendor` (string, optional): New vendor
     - `productType` (string, optional): New product type
     - `tags` (array of strings, optional): New tags (overwrites existing)
     - `status` (string, optional): `"ACTIVE"`, `"DRAFT"`, `"ARCHIVED"`, or `"UNLISTED"` (see `create-product`)
     - `templateSuffix` (string, optional): Theme template for the product page (see `create-product`)
     - `seo` (object, optional): `{ title, description }` for search engines
     - `metafields` (array of objects, optional): Metafields to set or update
     - `collectionsToJoin` (array of strings, optional): Collection GIDs to add the product to
     - `collectionsToLeave` (array of strings, optional): Collection GIDs to remove the product from
     - `redirectNewHandle` (boolean, optional): If true, old handle redirects to new handle

5. **`delete-product`**

   - Delete a product
   - Inputs:
     - `id` (string, required): Shopify product GID

6. **`manage-product-options`**

   - Create, update, or delete product options (e.g. Size, Color)
   - Inputs:
     - `productId` (string, required): Shopify product GID
     - `action` (string, required): `"create"`, `"update"`, or `"delete"`
     - `variantStrategy` (string, optional): `"LEAVE_AS_IS"` (default) or `"CREATE"` — controls whether new variant combinations are generated when adding options
     - For `action: "create"`:
       - `options` (array, required): Options to create, e.g. `[{ name: "Size", values: ["S", "M", "L"] }]`
     - For `action: "update"`:
       - `optionId` (string, required): Option GID to update
       - `name` (string, optional): New name for the option
       - `position` (number, optional): New position
       - `valuesToAdd` (array of strings, optional): Values to add
       - `valuesToDelete` (array of strings, optional): Value GIDs to remove
     - For `action: "delete"`:
       - `optionIds` (array of strings, required): Option GIDs to delete

7. **`manage-product-variants`**

   - Create or update product variants in bulk
   - Inputs:
     - `productId` (string, required): Shopify product GID
     - `strategy` (string, optional): How to handle the default variant when creating. `"DEFAULT"` (removes "Default Title" automatically), `"REMOVE_STANDALONE_VARIANT"` (recommended for full control), or `"PRESERVE_STANDALONE_VARIANT"`
     - `variants` (array, required): Variants to create or update. Each variant:
       - `id` (string, optional): Variant GID for updates. Omit to create new
       - `price` (string, optional): Price, e.g. `"49.00"`
       - `compareAtPrice` (string, optional): Compare-at price for showing discounts
       - `sku` (string, optional): SKU (mapped to `inventoryItem.sku`)
       - `tracked` (boolean, optional): Whether inventory is tracked. Set `false` for print-on-demand
       - `taxable` (boolean, optional): Whether the variant is taxable
       - `barcode` (string, optional): Barcode
       - `weight` (number, optional): Weight of the variant
       - `weightUnit` (string, optional): `"GRAMS"`, `"KILOGRAMS"`, `"OUNCES"`, or `"POUNDS"`
       - `optionValues` (array, optional): Option values, e.g. `[{ optionName: "Size", name: "A4" }]`
       - `mediaId` (string, optional): Product media GID (`gid://shopify/MediaImage/...`) to use as the variant's image. The media must already be attached to the product (see `add-product-media`) and should be `READY`
       - `inventoryPolicy` (string, optional): `"DENY"` stops sales at 0 inventory, `"CONTINUE"` allows overselling
   - Returns: `{ created, updated, userErrors }`. Each variant includes `inventoryPolicy`, `mediaId`, and `imageUrl`. `userErrors` are returned (tagged `operation: "create"` or `"update"`) rather than thrown, so always check them

8. **`delete-product-variants`**

   - Delete one or more variants from a product
   - Inputs:
     - `productId` (string, required): Shopify product GID
     - `variantIds` (array of strings, required): Variant GIDs to delete

### Product Media (2 tools)

1. **`add-product-media`**

   - Attach images to an existing product by public URL (uses `productUpdate` with `media`; `productCreateMedia` is deprecated)
   - Inputs:
     - `productId` (string, required): Shopify product GID
     - `media` (array, required): Images to attach, each `{ originalSource, alt? }`. `originalSource` must be a publicly accessible URL that Shopify can download
   - Returns: `{ productId, media, userErrors }`, where each new media item has `id`, `status`, `alt`, `imageUrl`, and `mediaErrors`
   - Shopify processes media asynchronously. New items usually start as `UPLOADED` or `PROCESSING` with `imageUrl: null`; use `get-product-media` to confirm they reach `READY`

2. **`get-product-media`**

   - List a product's media with processing status
   - Inputs:
     - `productId` (string, required): Shopify product GID
   - Returns: each item's `id`, `status` (`UPLOADED` / `PROCESSING` / `READY` / `FAILED`), `mediaContentType`, `alt`, `imageUrl`, and `mediaErrors` (explains a `FAILED` status)

**Example: give a variant its own image**

1. `add-product-media` with the image URL
2. `get-product-media` until the new item is `READY`, and copy its `id`
3. `manage-product-variants` with `{ id: "<variant GID>", mediaId: "<media GID>" }`

### Sales Channel Publishing (4 tools)

These tools work with sales channels (publications with an app catalog, such as Online Store and Point of Sale). Market and B2B catalogs are not included. Requires the `read_publications` and `write_publications` scopes.

1. **`get-publications`**

   - List the store's sales channels
   - Inputs: none
   - Returns: each channel's `id`, `name` (e.g. `"Online Store"`), `handle` (e.g. `"online_store"`), `autoPublish`, and `supportsFuturePublishing`

2. **`get-product-publications`**

   - Show whether a product is published on each sales channel
   - Inputs:
     - `productId` (string, required): Shopify product GID
   - Returns: `{ productId, title, publications }`, with `publicationId`, `name`, `published`, and `publishDate` for every channel

3. **`publish-product`**

   - Publish a product to one or more sales channels (uses `publishablePublish`)
   - Inputs:
     - `productId` (string, required): Shopify product GID
     - `publicationIds` (array of strings, optional): Publication GIDs from `get-publications`
     - `publicationNames` (array of strings, optional): Channel names exactly as returned by `get-publications`, e.g. `["Online Store", "Point of Sale"]`
     - Provide exactly one of `publicationIds` or `publicationNames`. A name that matches no channel, or more than one, is rejected before anything changes
   - Returns: the product's state on every channel afterwards, plus `userErrors`

4. **`unpublish-product`**

   - Unpublish a product from one or more sales channels (uses `publishableUnpublish`)
   - Inputs: same as `publish-product`
   - Returns: the product's state on every channel afterwards, plus `userErrors`

### Customer Management (7 tools)

1. **`get-customers`**

   - List customers with search, pagination, and sorting
   - Inputs:
     - `searchQuery` (string, optional): Freetext or Shopify query syntax (e.g. `"country:US tag:vip orders_count:>5"`)
     - `limit` (number, default: 10): Maximum number of customers to return
     - `sortKey` (string, optional): One of `CREATED_AT`, `ID`, `LAST_UPDATE`, `LOCATION`, `NAME`, `ORDERS_COUNT`, `RELEVANCE`, `TOTAL_SPENT`, `UPDATED_AT`
     - `reverse` (boolean, optional): Reverse the sort order
     - `after` / `before` (string, optional): Pagination cursors

2. **`get-customer-by-id`**

   - Get a single customer by ID with full details
   - Inputs:
     - `id` (string, required): Shopify customer ID (numeric only, e.g. `"6276879810626"`)
   - Returns: name, email, phone, addresses, tags, note, tax status, amount spent, order count, metafields

3. **`create-customer`**

   - Create a new customer
   - Inputs:
     - `firstName` (string, optional): Customer's first name
     - `lastName` (string, optional): Customer's last name
     - `email` (string, optional): Customer's email address
     - `phone` (string, optional): Customer's phone number
     - `tags` (array of strings, optional): Tags to apply
     - `note` (string, optional): Note about the customer
     - `taxExempt` (boolean, optional): Whether the customer is exempt from taxes
     - `metafields` (array of objects, optional): Custom metafields (`namespace`, `key`, `value`, `type`)
     - `addresses` (array of objects, optional): Customer addresses (`address1`, `address2`, `city`, `provinceCode`, `zip`, `country`, `phone`)

4. **`update-customer`**

   - Update a customer's information
   - Inputs:
     - `id` (string, required): Shopify customer ID (numeric only, e.g. `"6276879810626"`)
     - `firstName` (string, optional): Customer's first name
     - `lastName` (string, optional): Customer's last name
     - `email` (string, optional): Customer's email address
     - `phone` (string, optional): Customer's phone number
     - `tags` (array of strings, optional): Tags to apply to the customer
     - `note` (string, optional): Note about the customer
     - `taxExempt` (boolean, optional): Whether the customer is exempt from taxes
     - `emailMarketingConsent` (object, optional): Email marketing consent settings
       - `marketingState` (string, required): `"NOT_SUBSCRIBED"`, `"SUBSCRIBED"`, `"UNSUBSCRIBED"`, or `"PENDING"`
       - `consentUpdatedAt` (string, optional): ISO 8601 timestamp
       - `marketingOptInLevel` (string, optional): `"SINGLE_OPT_IN"`, `"CONFIRMED_OPT_IN"`, or `"UNKNOWN"`
     - `metafields` (array of objects, optional): Customer metafields

5. **`delete-customer`**

   - Delete a customer
   - Inputs:
     - `id` (string, required): Shopify customer ID (numeric only, e.g. `"6276879810626"`)

6. **`customer-merge`**

   - Merge two customer records into one
   - Inputs:
     - `customerOneId` (string, required): GID of the first customer
     - `customerTwoId` (string, required): GID of the second customer
     - `overrideFields` (object, optional): Override which fields to keep from which customer (firstName, lastName, email, phone, defaultAddress, note, tags)

7. **`manage-customer-address`**

   - Create, update, or delete a customer's mailing address
   - Inputs:
     - `customerId` (string, required): Customer GID
     - `action` (string, required): `"create"`, `"update"`, or `"delete"`
     - `addressId` (string, optional): Address GID (required for update/delete)
     - `address` (object, optional): Address fields (required for create/update): `address1`, `address2`, `city`, `company`, `countryCode`, `firstName`, `lastName`, `phone`, `provinceCode`, `zip`
     - `setAsDefault` (boolean, optional): Set as customer's default address

### Order Management (10 tools)

1. **`get-orders`**

   - Get orders with filtering, pagination, and sorting
   - Inputs:
     - `status` (string, optional): `"any"`, `"open"`, `"closed"`, or `"cancelled"`. Default `"any"`
     - `limit` (number, default: 10): Maximum number of orders to return
     - `query` (string, optional): Raw Shopify query string (e.g. `"financial_status:paid fulfillment_status:shipped tag:rush"`)
     - `sortKey` (string, optional): One of `CREATED_AT`, `ORDER_NUMBER`, `TOTAL_PRICE`, `FINANCIAL_STATUS`, `FULFILLMENT_STATUS`, `UPDATED_AT`, `CUSTOMER_NAME`, `PROCESSED_AT`, `ID`, `RELEVANCE`
     - `reverse` (boolean, optional): Reverse the sort order
     - `after` / `before` (string, optional): Pagination cursors
   - Line items include `customAttributes`: the properties the shopper entered, such as engraving text. `get-order-by-id` and `get-customer-orders` return them too

2. **`get-order-by-id`**

   - Get a specific order by ID with smart lookup — accepts order name (`#77235` or `77235`), numeric ID (`8054938337547`), or full GID (`gid://shopify/Order/...`)
   - Inputs:
     - `orderId` (string, required): Order name, numeric ID, or full GID
   - Returns: pricing, customer, shipping/billing addresses, line items, tags, notes, metafields, cancel reason, return status, discount codes, PO number, timestamps

3. **`update-order`**

   - Update an existing order
   - Inputs:
     - `id` (string, required): Shopify order GID
     - `tags` (array of strings, optional): New tags for the order
     - `email` (string, optional): Update customer email on the order
     - `note` (string, optional): Order notes
     - `phone` (string, optional): Phone number for the order
     - `poNumber` (string, optional): Purchase order number
     - `customAttributes` (array of objects, optional): Custom key-value attributes
     - `metafields` (array of objects, optional): Order metafields
     - `shippingAddress` (object, optional): Shipping address fields

4. **`get-customer-orders`**

   - Get orders for a specific customer with pagination and sorting
   - Inputs:
     - `customerId` (string, required): Shopify customer ID (numeric only, e.g. `"6276879810626"`)
     - `limit` (number, default: 10): Maximum number of orders to return
     - `sortKey` (string, optional): Same sort keys as `get-orders`
     - `reverse` (boolean, optional): Reverse the sort order
     - `after` / `before` (string, optional): Pagination cursors

5. **`order-cancel`**

   - Cancel an order with options for refunding, restocking, and customer notification. **Irreversible.**
   - Inputs:
     - `orderId` (string, required): Order GID
     - `reason` (string, required): `"CUSTOMER"`, `"DECLINED"`, `"FRAUD"`, `"INVENTORY"`, `"OTHER"`, or `"STAFF"`
     - `restock` (boolean, required): Whether to restock inventory
     - `notifyCustomer` (boolean, default: false): Notify the customer
     - `staffNote` (string, optional): Internal note
     - `refund` (boolean, optional): Refund to original payment method

6. **`order-close-open`**

   - Close or reopen an order
   - Inputs:
     - `orderId` (string, required): Order GID
     - `action` (string, required): `"close"` or `"open"`

7. **`order-mark-as-paid`**

   - Mark an order as paid (for manual/offline payments)
   - Inputs:
     - `orderId` (string, required): Order GID

8. **`create-fulfillment`**

   - Create a fulfillment (mark items as shipped) with optional tracking
   - Inputs:
     - `lineItemsByFulfillmentOrder` (array, required): Fulfillment orders and line items to fulfill
     - `trackingInfo` (object, optional): `{ number, url, company }` tracking details
     - `notifyCustomer` (boolean, default: false): Send shipping notification

9. **`refund-create`**

   - Create a full or partial refund with optional restocking
   - Inputs:
     - `orderId` (string, required): Order GID
     - `refundLineItems` (array, optional): Line items to refund with `lineItemId`, `quantity`, `restockType` (`CANCEL`/`RETURN`/`NO_RESTOCK`), `locationId`
     - `shipping` (object, optional): `{ amount, fullRefund }` shipping refund
     - `note` (string, optional): Refund note
     - `notify` (boolean, optional): Send refund notification. Confirm with the user before enabling, since it emails the customer
     - `currency` (string, optional): Currency code, when the refund is in a presentment currency different from the shop currency

10. **`create-draft-order`**

    - Create a draft order for phone/chat sales, invoicing, or wholesale
    - Inputs:
      - `lineItems` (array, required): Product variants (`variantId`) or custom items (`title` + price). Max 499
      - `customerId` (string, optional): Customer GID
      - `email`, `phone`, `note`, `tags`, `poNumber` (optional)
      - `shippingAddress`, `billingAddress` (objects, optional)
      - `useCustomerDefaultAddress` (boolean, optional): Use the customer's default address
      - `taxExempt` (boolean, optional): Whether the draft order is tax exempt
      - `appliedDiscount` (object, optional): `{ title, value, valueType }` order-level discount

### Draft Order Management (1 tool)

1. **`complete-draft-order`**

   - Complete a draft order, converting it into a real order
   - Inputs:
     - `draftOrderId` (string, required): Draft order GID
     - `paymentGatewayId` (string, optional): Payment gateway GID

### Metafield Management (5 tools)

1. **`get-metafields`**

   - Get metafields for any Shopify resource (products, orders, customers, variants, collections, etc.)
   - Inputs:
     - `ownerId` (string, required): GID of any resource
     - `keys` (array of strings, optional): Specific metafields to fetch, as `namespace.key` (e.g. `["custom.color"]`). Use this when you only need certain metafields
     - `namespace` (string, optional): Filter by namespace. Ignored when `keys` is provided
     - `first` (number, default: 25, max 50): Number of metafields to return
     - `after` (string, optional): Pagination cursor

2. **`set-metafields`**

   - Set metafields on any Shopify resource. Creates or updates up to 25 metafields atomically
   - Inputs:
     - `metafields` (array, required): Metafields to set, each with `ownerId`, `key`, `value`, and optional `namespace`, `type`

3. **`delete-metafields`**

   - Delete metafields from any Shopify resource
   - Inputs:
     - `metafields` (array, required): Metafields to delete, each with `ownerId`, `namespace`, `key`

4. **`create-metafield-definition`**

   - Create a custom field on products, collections, pages, and other resources. Needs the scope of the resource it belongs to (e.g. `write_products`)
   - Inputs:
     - `ownerType` (string, required): e.g. `PRODUCT`, `COLLECTION`, `PAGE`
     - `name` (string, required): Name shown in the Shopify admin
     - `key` (string, required): 2-64 letters, numbers, hyphens, or underscores
     - `type` (string, required): e.g. `"single_line_text_field"`, `"rich_text_field"`, `"file_reference"`. Can't be changed later
     - `namespace` (string, default: `"custom"`)
     - `description` (string, optional): Help text shown in the Shopify admin
     - `storefrontAccess` (string, optional): `"PUBLIC_READ"` lets the storefront read the values, which makes them public. `"NONE"` keeps them private. If omitted, Shopify's default applies
     - `pin` (boolean, optional): Show the field on the resource's page in the Shopify admin
     - `validations` (array, optional): `{ name, value }` [validation options](https://shopify.dev/docs/apps/build/metafields/list-of-validation-options)

5. **`update-metafield-definition`**

   - Update a definition's `name`, `description`, `storefrontAccess`, `pin`, or `validations`
   - Inputs: `ownerType` and `key` (required) and `namespace` (default `"custom"`) find the definition and can't be changed

### Inventory Management (2 tools)

1. **`inventory-set-quantities`**

   - Set absolute inventory quantities for items at specific locations
   - Inputs:
     - `reason` (string, required): Reason for change (e.g. `"correction"`, `"cycle_count_available"`)
     - `name` (string, required): `"available"` or `"on_hand"`
     - `quantities` (array, required): Items with `inventoryItemId`, `locationId`, `quantity`, and optional `changeFromQuantity`
       - `changeFromQuantity` (integer or null, optional): The quantity you expect is currently stored. Shopify only applies the change if it still matches, and otherwise returns a `CHANGE_FROM_QUANTITY_STALE` error. Omit it (or pass `null`) to set the quantity without this check
     - `idempotencyKey` (string, optional): Idempotency key for the request, which Admin API 2026-04 and later require. If omitted, a new UUID is generated for each call. Reuse a key only to retry the exact same request
   - Returns: `{ idempotencyKey, adjustmentGroup, userErrors }`. `userErrors` include a `code` (e.g. `CHANGE_FROM_QUANTITY_STALE`, `IDEMPOTENCY_KEY_PARAMETER_MISMATCH`) and are returned rather than thrown, so always check them

2. **`update-inventory-item`**

   - Set an inventory item's unit cost and/or whether its inventory is tracked
   - Inputs:
     - `inventoryItemId` (string, required): `gid://shopify/InventoryItem/123` or just `123`. This is the inventory item ID, not the variant ID (get it from `get-inventory-items` or `get-product-variants-detailed`). A GID of another type, such as a `ProductVariant` GID, is rejected
     - `cost` (number or decimal string, optional): Unit cost in the shop's currency, e.g. `12.5` or `"12.50"`. Must be >= 0
     - `tracked` (boolean, optional): Whether Shopify tracks inventory for this item
     - Provide at least one of `cost` or `tracked`
   - Returns: `{ inventoryItemId, unitCost: { amount, currencyCode }, tracked, variantId, productId, productTitle, userErrors }`
   - If Shopify returns `userErrors`, the call fails as a tool error with their messages, so a rejected update is never mistaken for success
   - Read the cost back with `get-inventory-items`, which returns `inventoryItem.unitCost`

### Tag Management (2 tools)

1. **`manage-tags`**

   - Add or remove tags on any taggable resource (orders, products, customers, draft orders, articles)
   - Inputs:
     - `id` (string, required): GID of the resource (e.g. `gid://shopify/Product/123`)
     - `tags` (array of strings, required): Tags to add or remove
     - `action` (string, required): `"add"` or `"remove"`

2. **`manage-tags-bulk`**

   - Bulk add or remove tags on up to 100 resources in a single call (runs mutations in parallel)
   - Inputs:
     - `ids` (array of strings, required): Resource GIDs (up to 100). For larger sets, call multiple times
     - `tags` (array of strings, required): Tags to add or remove
     - `action` (string, required): `"add"` or `"remove"`

### Collection Management (6 tools)

1. **`get-collections`**

   - List collections, optionally filtered by a search query
   - Inputs:
     - `query` (string, optional): Shopify query syntax (e.g. `"title:Summer"` or `"collection_type:smart"`)
     - `first` (number, default: 25, max 250): Number of collections to return
     - `fields` (array, optional): Standard field selection
   - Returns the first page only (no cursors, sorting, or count-only mode)

2. **`get-collection-by-id`**

   - Get a single collection with full details including products, rules (smart collections), SEO, and image
   - Inputs:
     - `collectionId` (string, required): Collection ID (e.g. `gid://shopify/Collection/123` or just `123`)
     - `productsFirst` (number, default: 25, max 100): Number of products to include (0 to skip)
     - `fields` (array, optional): Collection-level fields to fetch (`id`, `title`, `handle`, `descriptionHtml`, `sortOrder`, `templateSuffix`, `updatedAt`, `productsCount`, `ruleSet`, `sources`, `image`, `seo`). `sources` shows how products are included, such as tag rules, and is only returned when requested

3. **`create-collection`**

   - Create a collection filled by product tags, hand-picked products, or both. It isn't visible on any sales channel until you call `publish-collection`. Uses collection `sources`, which need API version 2026-07 or later
   - Inputs:
     - `title` (string, required)
     - `tags` (array of strings, optional): Automatically include products with these tags
     - `matchTags` (string, default: `"ANY"`): Whether a product needs `"ANY"` of the tags or `"ALL"` of them
     - `productIds` (array of strings, optional, max 250): Products to include by hand
     - `handle`, `descriptionHtml`, `image` (`{ src, altText }`), `sortOrder`, `templateSuffix`, `seo` (optional)

4. **`update-collection`**

   - Update a collection's details or which products it includes. Only the fields you pass change
   - Inputs:
     - `collectionId` (string, required): GID or bare number
     - `title` and the optional fields of `create-collection`
     - `redirectNewHandle` (boolean, optional): If true, the old handle redirects to the new one
     - `tags`, `matchTags` (optional): Replace the tag rule. An empty `tags` array removes it. Other conditions, such as product type, are kept
     - `productIdsToAdd`, `productIdsToRemove` (arrays of strings, optional, max 250): Hand-picked products to add or remove
   - Product changes are refused on collections with several product sources of their own; change those in the Shopify admin

5. **`publish-collection`**

   - Publish a collection to one or more sales channels
   - Inputs: `collectionId` (required), and exactly one of `publicationIds` or `publicationNames`, as in `publish-product`
   - Returns: the collection's state on every channel afterwards, plus `userErrors`

6. **`unpublish-collection`**

   - Unpublish a collection from one or more sales channels. Same inputs as `publish-collection`

### Online Store Content (13 tools)

**Pages** (`read_content`, `write_content`)

1. **`get-pages`** — List pages with handle, template, and visibility. Inputs: `query`, `first` (default 50, max 250), `after`
2. **`get-page-by-id`** — Get one page with its full HTML body. Input: `pageId` (GID or bare number)
3. **`create-page`** — Create a page. Inputs: `title` (required), `handle`, `body` (HTML), `templateSuffix`, `isPublished`. Pages start hidden unless `isPublished` is true
4. **`update-page`** — Update a page. Inputs: `pageId` (required), any of the `create-page` fields, and `redirectNewHandle`. `body` replaces the whole page body

**Menus** (`read_online_store_navigation`, `write_online_store_navigation`)

5. **`get-menus`** — List navigation menus with their nested items. Inputs: `first` (default 25, max 50), `after`
6. **`create-menu`** — Create a menu. It doesn't show on the site until a theme section uses it. Inputs (all required):
   - `title`, `handle`
   - `items`: up to three nested levels of `{ title, type, resourceId?, url?, tags?, items? }`. Types such as `COLLECTION` and `PAGE` need `resourceId`, `HTTP` needs `url`, and `FRONTPAGE` needs neither
7. **`update-menu`** — Update a menu. Inputs: `menuId` (required), `title`, `handle`, `items`. `items` is the complete new list, so items left out are removed. Returns `previousMenu` so the old items can be restored

**Redirects** (`read_online_store_navigation`, `write_online_store_navigation`)

8. **`get-redirects`** — List URL redirects. Inputs: `query`, `first` (default 50, max 250), `after`
9. **`create-redirect`** — Create a URL redirect. Inputs (both required): `path` (e.g. `/old-page`), `target` (a path or full URL)

**Files** (`read_files`, `write_files`)

10. **`get-files`** — List files, newest first, or fetch specific ones. Inputs: `ids`, or `query`, `first` (default 25, max 100), `after`. Returns each file's `status`, `url`, and `themeReference` (the `shopify://shop_images/...` address that theme image settings use)
11. **`upload-files`** — Upload up to 20 images to the store's Files area, where they get a public URL. Input: `files`, each with `url` or `filePath`, plus optional `filename` and `alt`
    - `filePath` is an absolute path on the computer running this server. Only JPEG, PNG, GIF, WebP, and HEIC images up to 20 MB are accepted, checked by content rather than by extension
    - Shopify processes files after the upload, so call `get-files` with the returned IDs until `status` is `READY`

**Themes, read only** (`read_themes`)

12. **`get-themes`** — List themes with their ID, name, and role (`MAIN` is the live theme). Input: `first` (default 25, max 50)
13. **`get-theme-files`** — List a theme's files, or read specific ones. Inputs: `themeId` (required), `filenames` (up to 50, `*` matches any characters), `includeContent` (default false, needs `filenames`), `first` (default 250, max 500), `after`

There are no tools to change, publish, or delete themes. To edit theme files, use [Shopify's GitHub integration](https://shopify.dev/docs/storefronts/themes/tools/github) or [Shopify CLI](https://shopify.dev/docs/storefronts/themes/tools/cli).

### Configuration & Discovery (4 tools)

1. **`get-shop-info`** — Get shop details (name, domain, plan, currency, timezone, etc.). No inputs
2. **`get-metafield-definitions`** — List metafield definitions for an owner type. Inputs: `ownerType` (required, e.g. `PRODUCT`, `ORDER`, `CUSTOMER`), `first` (default 50, max 100)
3. **`get-locations`** — List locations with addresses and fulfillment service info. Inputs: `includeInactive` (default false), `first` (default 50, max 100)
4. **`get-markets`** — List markets with regions, currencies, and domains. Input: `first` (default 25, max 50)

### Enhanced Order & Fulfillment (3 tools)

Each takes `orderId`: a GID (`gid://shopify/Order/123`) or the bare number.

1. **`get-order-transactions`** — Get payment transactions for an order (gateway, status, amounts, card details)
2. **`get-fulfillment-orders`** — Get fulfillment orders for an order (line items, assigned location, status)
3. **`get-order-refund-details`** — Get refund history for an order (line items, amounts, restocking)

### Inventory & Pricing (4 tools)

See also `inventory-set-quantities` and `update-inventory-item` under [Inventory Management](#inventory-management-2-tools).

1. **`get-inventory-levels`** — Get inventory levels for an item across locations. Input: `inventoryItemId` (GID or bare number)
2. **`get-inventory-items`** — Get inventory items for a product (unit cost, tracking, country of origin). Input: `productId` (GID or bare number)
3. **`get-price-lists`** — List price lists with fixed prices and quantity rules. Input: `first` (default 25, max 50)
4. **`get-product-variants-detailed`** — Get detailed variant info (inventory, pricing, images, metafields). Inputs: `productId` (GID or bare number), `first` (default 50, max 100), `fields`

### Order Query Filter Reference

The `get-orders` tool's `query` parameter supports [Shopify search syntax](https://shopify.dev/docs/api/usage/search-syntax):

| Filter | Example |
|--------|---------|
| `name` | `name:#77235` |
| `created_at` | `created_at:>2024-01-01` or `created_at:2024-01-01..2024-03-31` |
| `updated_at` | `updated_at:>2024-06-01` |
| `financial_status` | `financial_status:paid` |
| `fulfillment_status` | `fulfillment_status:shipped` |
| `status` | `status:open` |
| `email` | `email:customer@example.com` |
| `tag` / `tag_not` | `tag:vip tag_not:wholesale` |
| `discount_code` | `discount_code:SUMMER20` |
| `sku` | `sku:PROD-001` |
| `risk_level` | `risk_level:high` |
| `gateway` | `gateway:shopify_payments` |
| `test` | `test:true` |

## Debugging

If you encounter issues, check Claude Desktop's MCP logs.

macOS:

```
tail -n 20 -f ~/Library/Logs/Claude/mcp*.log
```

Windows (PowerShell):

```
Get-Content "$env:APPDATA\Claude\logs\mcp*.log" -Tail 20 -Wait
```

Common causes:

- **"Access denied for … field"**: the app is missing a scope. See the scope table under [Authentication](#authentication), then release a new app version, approve it on the store, and restart the server.
- **Tools don't appear**: fully quit and restart Claude Desktop after editing its config.

## Releasing

Releases are published automatically by `.github/workflows/publish.yml` when a version bump reaches `main`:

1. In your PR, bump `version` in `package.json` and both `version` fields in `server.json` (they must match, or the workflow fails).
2. Merge to `main`. The workflow publishes to npm (with provenance), publishes to the MCP Registry, and creates a `vX.Y.Z` GitHub release.

Merges that don't change the version publish nothing.

## Credits

This project builds on the work of:

- **[GeLi2001/shopify-mcp](https://github.com/GeLi2001/shopify-mcp)**: the original Shopify MCP server
- **[lucasjahn/shopify-mcp](https://github.com/lucasjahn/shopify-mcp)**: a fork of the original that added field selection, count-only mode, and many of the read-only tools

Thank you to both projects and their contributors.

## License

MIT. See [LICENSE](LICENSE). The original copyright notice is retained.
