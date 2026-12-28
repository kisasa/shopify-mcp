import type { ShopifyTool } from "../lib/toolUtils.js";

// Product tools
import { getProducts } from "./getProducts.js";
import { getProductById } from "./getProductById.js";
import { createProduct } from "./createProduct.js";
import { updateProduct } from "./updateProduct.js";
import { deleteProduct } from "./deleteProduct.js";
import { manageProductVariants } from "./manageProductVariants.js";
import { deleteProductVariants } from "./deleteProductVariants.js";
import { manageProductOptions } from "./manageProductOptions.js";
import { addProductMedia } from "./addProductMedia.js";
import { getProductMedia } from "./getProductMedia.js";

// Order tools
import { getOrders } from "./getOrders.js";
import { getOrderById } from "./getOrderById.js";
import { updateOrder } from "./updateOrder.js";
import { createDraftOrder } from "./createDraftOrder.js";
import { completeDraftOrder } from "./completeDraftOrder.js";
import { orderCancel } from "./orderCancel.js";
import { orderCloseOpen } from "./orderCloseOpen.js";
import { orderMarkAsPaid } from "./orderMarkAsPaid.js";
import { createFulfillment } from "./createFulfillment.js";
import { createRefund } from "./createRefund.js";

// Customer tools
import { getCustomers } from "./getCustomers.js";
import { getCustomerById } from "./getCustomerById.js";
import { getCustomerOrders } from "./getCustomerOrders.js";
import { createCustomer } from "./createCustomer.js";
import { updateCustomer } from "./updateCustomer.js";
import { deleteCustomer } from "./deleteCustomer.js";
import { mergeCustomers } from "./mergeCustomers.js";
import { manageCustomerAddress } from "./manageCustomerAddress.js";

// Metafield tools
import { getMetafields } from "./getMetafields.js";
import { setMetafields } from "./setMetafields.js";
import { deleteMetafields } from "./deleteMetafields.js";

// Convenience / cross-resource tools
import { manageTags } from "./manageTags.js";
import { manageTagsBulk } from "./manageTagsBulk.js";
import { setInventoryQuantities } from "./setInventoryQuantities.js";
import { updateInventoryItem } from "./updateInventoryItem.js";

// Configuration & discovery tools
import { getShopInfo } from "./getShopInfo.js";
import { getMetafieldDefinitions } from "./getMetafieldDefinitions.js";
import { getLocations } from "./getLocations.js";
import { getMarkets } from "./getMarkets.js";
import { getCollections } from "./getCollections.js";

// Enhanced order & fulfillment tools
import { getOrderTransactions } from "./getOrderTransactions.js";
import { getFulfillmentOrders } from "./getFulfillmentOrders.js";
import { getOrderRefundDetails } from "./getOrderRefundDetails.js";
import { getCollectionById } from "./getCollectionById.js";

// Inventory & pricing read tools
import { getInventoryLevels } from "./getInventoryLevels.js";
import { getInventoryItems } from "./getInventoryItems.js";
import { getPriceLists } from "./getPriceLists.js";
import { getProductVariantsDetailed } from "./getProductVariantsDetailed.js";

// Sales channel publishing tools
import { getPublications } from "./getPublications.js";
import { getProductPublications } from "./getProductPublications.js";
import { publishProduct } from "./publishProduct.js";
import { unpublishProduct } from "./unpublishProduct.js";

// Collection write tools
import { createCollection } from "./createCollection.js";
import { updateCollection } from "./updateCollection.js";
import { publishCollection } from "./publishCollection.js";
import { unpublishCollection } from "./unpublishCollection.js";

// Metafield definition write tools
import { createMetafieldDefinition } from "./createMetafieldDefinition.js";
import { updateMetafieldDefinition } from "./updateMetafieldDefinition.js";

// Online store content tools
import { getPages } from "./getPages.js";
import { getPageById } from "./getPageById.js";
import { createPage } from "./createPage.js";
import { updatePage } from "./updatePage.js";
import { getMenus } from "./getMenus.js";
import { createMenu } from "./createMenu.js";
import { updateMenu } from "./updateMenu.js";
import { getRedirects } from "./getRedirects.js";
import { createRedirect } from "./createRedirect.js";
import { getFiles } from "./getFiles.js";
import { uploadFiles } from "./uploadFiles.js";
import { getThemes } from "./getThemes.js";
import { getThemeFiles } from "./getThemeFiles.js";

export const tools: ShopifyTool[] = [
  // Products (10)
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  manageProductVariants,
  deleteProductVariants,
  manageProductOptions,
  addProductMedia,
  getProductMedia,
  // Orders (10)
  getOrders,
  getOrderById,
  updateOrder,
  createDraftOrder,
  completeDraftOrder,
  orderCancel,
  orderCloseOpen,
  orderMarkAsPaid,
  createFulfillment,
  createRefund,
  // Customers (8)
  getCustomers,
  getCustomerById,
  getCustomerOrders,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  mergeCustomers,
  manageCustomerAddress,
  // Metafields (3)
  getMetafields,
  setMetafields,
  deleteMetafields,
  // Convenience (4)
  manageTags,
  manageTagsBulk,
  setInventoryQuantities,
  updateInventoryItem,
  // Configuration & discovery (5)
  getShopInfo,
  getMetafieldDefinitions,
  getLocations,
  getMarkets,
  getCollections,
  // Enhanced order & fulfillment (4)
  getOrderTransactions,
  getFulfillmentOrders,
  getOrderRefundDetails,
  getCollectionById,
  // Inventory & pricing reads (4)
  getInventoryLevels,
  getInventoryItems,
  getPriceLists,
  getProductVariantsDetailed,
  // Sales channel publishing (4)
  getPublications,
  getProductPublications,
  publishProduct,
  unpublishProduct,
  // Collection writes (4)
  createCollection,
  updateCollection,
  publishCollection,
  unpublishCollection,
  // Metafield definition writes (2)
  createMetafieldDefinition,
  updateMetafieldDefinition,
  // Online store content (13)
  getPages,
  getPageById,
  createPage,
  updatePage,
  getMenus,
  createMenu,
  updateMenu,
  getRedirects,
  createRedirect,
  getFiles,
  uploadFiles,
  getThemes,
  getThemeFiles,
];
