/**
 * Hype2Hand Backend API Types
 * Matched 1:1 with FastAPI routers in `apps/api/app/`.
 * All `*_minor` values are integer VND amounts; datetimes are ISO-8601 UTC strings.
 */

export type UserRole =
  | "BUYER"
  | "SELLER"
  | "C2C_SELLER"
  | "MODERATOR"
  | "SHOP_OPERATOR"
  | "ADMIN"
  | (string & {});

/* -------------------------------------------------------------------------- */
/* Meta & Health                                                              */
/* -------------------------------------------------------------------------- */

export interface HealthResponse {
  status: string;
  service: string;
}

export interface HealthReadyResponse extends HealthResponse {
  database: string;
}

export interface ApiMetaResponse {
  name: string;
  version: string;
  docs: string;
}

/* -------------------------------------------------------------------------- */
/* Identity & Auth (`/api/v1/auth`)                                           */
/* -------------------------------------------------------------------------- */

export interface RegisterRequest {
  email: string;
  password: string;
  display_name: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthTokenResponse {
  access_token: string;
  token_type: "bearer" | string;
  user_id: string;
  display_name: string;
  roles: UserRole[];
}

export interface AuthMeResponse {
  user_id: string;
  display_name: string;
  email: string;
  roles: UserRole[];
}

/* -------------------------------------------------------------------------- */
/* Blindbox (`/api/v1/blindboxes`)                                            */
/* -------------------------------------------------------------------------- */

export interface BlindboxSku {
  id: string;
  sku_code: string;
  variant_label: string | null;
  price_minor: number;
  currency_code: string;
  status: string;
  available_quantity: number | null;
}

export interface BlindboxProduct {
  id: string;
  title: string;
  slug: string;
  description: string;
  series_name: string | null;
  category_slug?: string | null;
  category_name?: string | null;
  seal_condition: string;
  randomness_type: string;
  duplicates_possible: boolean;
  randomness_disclosure: Record<string, unknown> | null;
  skus: BlindboxSku[];
}

export interface BlindboxListResponse {
  items: BlindboxProduct[];
  limit: number;
  offset: number;
}

export interface CreateCartResponse {
  cart_id: string;
  guest_token: string;
}

export interface AddCartItemRequest {
  sku_id: string;
  quantity?: number;
}

export interface AddCartItemResponse {
  cart_id: string;
  sku_id: string;
  quantity: number;
}

export interface CheckoutRequest {
  cart_id: string;
  guest_token: string;
  shipping_address: Record<string, unknown>;
  shipping_minor?: number;
  payment_method?: "cod" | "bank_transfer" | "wallet";
}

export interface CheckoutResponse {
  order_id: string;
  order_number: string;
  status: string;
  payment_status: string;
  subtotal_minor: number;
  shipping_minor: number;
  total_minor: number;
  currency_code: string;
  payment_attempt_id: string;
  reservation_count: number;
  paymentMethod?: "cod" | "bank_transfer";
}

export type PaymentSimulationResult = "success" | "failed" | "pending";

export interface SimulatePaymentRequest {
  result: PaymentSimulationResult;
}

export interface SimulatePaymentResponse {
  payment_attempt_id: string;
  payment_status: string;
  order_id: string;
  order_status: string;
  idempotent?: boolean;
}

/* -------------------------------------------------------------------------- */
/* Auctions (`/api/v1/auctions`)                                              */
/* -------------------------------------------------------------------------- */

export type AuctionStatus =
  | "scheduled"
  | "live"
  | "ended"
  | "ended_no_bids"
  | "ended_with_winner"
  | (string & {});

export interface AuctionSummary {
  auction_session_id: string;
  listing_id: string;
  title: string;
  description: string;
  condition_code: string;
  defects_disclosure: string | null;
  included_items: string | null;
  image_url: string | null;
  seller_name: string | null;
  status: AuctionStatus;
  currency_code: string;
  starting_bid_minor: number;
  current_bid_minor: number | null;
  minimum_bid_minor: number;
  minimum_increment_minor: number;
  bid_count: number;
  starts_at: string;
  ends_at: string;
}

export interface AuctionListResponse {
  items: AuctionSummary[];
  limit: number;
  offset: number;
}

export interface AuctionBidHistoryItem {
  bid_id: string;
  amount_minor: number;
  sequence_number: number;
  accepted_at: string;
}

export interface AuctionDetail {
  auction_session_id: string;
  listing_id: string;
  title: string;
  description: string;
  condition_code: string;
  defects_disclosure: string | null;
  included_items: string | null;
  provenance_note: string | null;
  seller_name: string | null;
  status: AuctionStatus;
  currency_code: string;
  starting_bid_minor: number;
  current_bid_minor: number | null;
  minimum_bid_minor: number;
  minimum_increment_minor: number;
  starts_at: string;
  ends_at: string;
  bid_history: AuctionBidHistoryItem[];
}

export interface PlaceBidRequest {
  amount_minor: number;
  idempotency_key?: string | null;
}

export interface PlaceBidResponse {
  accepted: boolean;
  idempotent: boolean;
  bid_id: string;
  amount_minor: number;
  minimum_next_bid_minor?: number;
}

export interface BidValidationErrorDetail {
  minimum_bid_minor?: number;
  current_bid_minor?: number;
  message?: string;
}

export interface SettleAuctionResponse {
  settled: boolean;
  idempotent?: boolean;
  auction_order_id?: string;
  winning_bid_id?: string;
  winner_user_id?: string;
  payment_deadline?: string;
  winner?: null;
  status?: string;
}

/* -------------------------------------------------------------------------- */
/* Categories & Role Workflows (`/api/v1`)                                    */
/* -------------------------------------------------------------------------- */

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
}

export interface CategoryListResponse {
  items: CategoryItem[];
}

export interface BuyerOrderItem {
  id: string;
  order_number: string;
  status: string;
  payment_status: string;
  total_minor: number;
  currency_code: string;
}

export interface BuyerOrderListResponse {
  items: BuyerOrderItem[];
}

export interface SellerOnboardingRequest {
  seller_name: string;
  contact_preferences?: string | null;
}

export interface SellerOnboardingResponse {
  seller_profile_id: string;
  onboarding_status: string;
}

export interface CreateSellerListingRequest {
  category_id: string;
  title: string;
  description: string;
  condition_code: string;
  defects_disclosure?: string | null;
  included_items?: string | null;
}

export interface CreateSellerListingResponse {
  listing_id: string;
  moderation_status: string;
}

export interface SellerListingItem {
  id: string;
  title: string;
  status: string;
  moderation_status: string;
}

export interface SellerListingListResponse {
  items: SellerListingItem[];
}

export interface ModerationListingItem {
  id: string;
  title: string;
  description: string;
  condition_code: string;
  defects_disclosure: string | null;
  moderation_status: string;
}

export interface ModerationListingListResponse {
  items: ModerationListingItem[];
}

export type ModerationDecision = "approved" | "changes_requested" | "rejected";

export interface ReviewModerationListingRequest {
  decision: ModerationDecision;
  reason: string;
}

export interface ReviewModerationListingResponse {
  listing_id: string;
  moderation_status: string;
}

export interface ShopInventoryItem {
  sku_id: string;
  sku_code: string;
  status: string;
  on_hand_qty: number;
  reserved_qty: number;
  available_qty: number;
}

export interface ShopInventoryListResponse {
  items: ShopInventoryItem[];
}

export interface AdjustInventoryRequest {
  quantity_delta: number;
  reason: string;
}

export interface AdjustInventoryResponse {
  sku_id: string;
  on_hand_qty: number;
  available_qty: number;
}

export interface ShopOrderItem {
  id: string;
  order_number: string;
  status: string;
  payment_status: string;
  total_minor: number;
}

export interface ShopOrderListResponse {
  items: ShopOrderItem[];
}

export interface CreateShipmentRequest {
  carrier_code: string;
  tracking_number: string;
}

export interface CreateShipmentResponse {
  shipment_id: string;
  tracking_number: string;
  status: string;
  idempotent: boolean;
}

export interface AuthorizationCheckResponse {
  authorized: boolean;
  area: string;
  user_id: string;
  roles: UserRole[];
}

/* -------------------------------------------------------------------------- */
/* Local Cart State (FE-managed, synced with cart_id + guest_token)           */
/* -------------------------------------------------------------------------- */

export interface StoredCartSession {
  cartId: string;
  guestToken: string;
}

export interface LocalCartItem {
  skuId: string;
  title: string;
  slug?: string;
  categorySlug?: string | null;
  categoryName?: string | null;
  skuCode: string;
  variantLabel?: string | null;
  priceMinor: number;
  quantity: number;
}

export interface CollectorCatalogItem {
  card_number: number;
  title: string;
  wish_message?: string | null;
  rarity: string;
  serial_prefix: string;
  artwork_key: string | null;
  external_card_id: string | null;
  card_type: string | null;
  frame_type: string | null;
  market_rarity: string | null;
  set_code: string | null;
  source_url: string | null;
}

export interface CollectorCatalogResponse {
  items: CollectorCatalogItem[];
  count: number;
}

export interface CollectorCardItem {
  id: string;
  card_number: number;
  title: string;
  wish_message?: string | null;
  rarity: string;
  serial_prefix: string;
  artwork_key: string | null;
  external_card_id: string | null;
  card_type: string | null;
  frame_type: string | null;
  market_rarity: string | null;
  set_code: string | null;
  source_url: string | null;
  acquired_at: string;
}

export interface CollectorCardCollectionResponse {
  items: CollectorCardItem[];
  count: number;
}

export interface RecommerceProductImage {
  url: string;
  alt: string | null;
}

export interface RecommerceReview {
  id: string;
  stars: number;
  comment: string;
  buyer_name: string;
  created_at: string;
}

export interface ShoppingReviewListResponse {
  average: number;
  count: number;
  filtered_count: number;
  stars: number | null;
  star_counts: Record<string, number>;
  items: RecommerceReview[];
}

export interface RecommerceProduct {
  id: string;
  title: string;
  slug: string;
  description: string;
  condition_code: string;
  defects_disclosure: string | null;
  included_items: string | null;
  price_minor: number;
  currency_code: string;
  available_quantity: number;
  status: string;
  category_id: string;
  category_name: string | null;
  category_slug: string | null;
  seller_name: string;
  images: RecommerceProductImage[];
  rating_average: number;
  review_count: number;
  rating_counts?: Record<string, number>;
  reviews?: RecommerceReview[];
}

export interface ShoppingCategory {
  id: string;
  name: string;
  slug: string;
  product_count: number;
}

export interface ShoppingProductListResponse {
  items: RecommerceProduct[];
  total: number;
  limit: number;
  offset: number;
  sort?: "newest" | "price_asc" | "price_desc" | "rating";
}

export interface ShoppingCartLine {
  product: RecommerceProduct;
  quantity: number;
}

export interface ShoppingCartResponse {
  items: ShoppingCartLine[];
  count: number;
}

export interface ShoppingCheckoutResponse {
  order_id: string;
  order_number: string;
  status: string;
  payment_status: string;
  payment_method: "cod" | "bank_transfer" | "wallet";
  subtotal_minor: number;
  shipping_minor: number;
  total_minor: number;
  currency_code: string;
  payment_attempt_id: string;
}

export interface AuctionRoomLot {
  room_lot_id: string;
  position: number;
  status: string;
  title: string;
  description: string;
  condition_code: string;
  image_url: string | null;
  seller_name: string | null;
  auction_session_id: string;
  current_bid_id: string | null;
  current_bid_minor: number | null;
  minimum_bid_minor: number;
  minimum_increment_minor: number;
  callout_count: number;
  callout_due_at: string | null;
  ends_at: string | null;
  winner_user_id: string | null;
  product_deposit_minor: number | null;
  callouts?: Array<{
    sequence_number: number;
    callout_count: number;
    bid_id: string | null;
    amount_minor: number;
    occurred_at: string;
  }>;
}

export interface AuctionRoom {
  room_id: string;
  title: string;
  description: string | null;
  status: string;
  entry_deposit_minor: number;
  entry_deposit_rate_bps?: number;
  countdown_seconds: number;
  callout_interval_seconds: number;
  current_position: number;
  starts_at: string;
  ends_at: string | null;
  lot_count?: number;
  lots?: AuctionRoomLot[];
}

/* -------------------------------------------------------------------------- */
/* Journal, Wallet & Session Passes                                           */
/* -------------------------------------------------------------------------- */

export interface JournalPost {
  id: string;
  title: string;
  body: string;
  image_url: string | null;
  published_at: string | null;
  comment_count?: number;
  like_count?: number;
  view_count?: number;
}

export interface JournalLikeResponse {
  liked: boolean;
  like_count: number;
}

export interface JournalViewResponse {
  view_count: number;
}

export interface JournalSubscriptionResponse {
  subscribed: boolean;
  subscriber_count: number;
}

export interface JournalComment {
  id: string;
  body: string;
  author_name: string;
  created_at: string;
}

export interface JournalCommentListResponse {
  items: JournalComment[];
}

export interface BuyerRecommerceOrderItem {
  id: string;
  order_number: string;
  status: string;
  payment_status: string;
  payment_method: string;
  subtotal_minor: number;
  shipping_minor: number;
  total_minor: number;
  currency_code: string;
  created_at: string;
}

export interface BuyerRecommerceOrderListResponse {
  items: BuyerRecommerceOrderItem[];
}

export interface BuyerAuctionOrderItem {
  order_id: string;
  order_number: string;
  auction_session_id: string;
  listing_title: string;
  status: string;
  payment_status: string;
  currency_code: string;
  winning_amount_minor: number;
  deposit_paid_minor: number;
  total_due_minor: number;
  remaining_due_minor: number;
  payment_due_at: string;
  paid_at: string | null;
}

export interface BuyerAuctionOrderListResponse {
  items: BuyerAuctionOrderItem[];
}

export interface WalletSummary {
  balance_minor: number;
  currency_code: string;
  session_passes: number;
  escrow_minor: number;
}

export interface WalletTransactionItem {
  id: string;
  transaction_type: string;
  amount_minor: number;
  balance_after_minor: number;
  description: string;
  reference_type: string | null;
  reference_id: string | null;
  created_at: string;
}

export interface WalletTransactionListResponse {
  items: WalletTransactionItem[];
}

/* -------------------------------------------------------------------------- */
/* Operations & Analytics Admin Console (`/api/v1/admin/*`)                   */
/* -------------------------------------------------------------------------- */

export type AdminPrimaryRole = "ADMIN" | "SHOP_OPERATOR" | "MODERATOR";

export type StockHealthLevel = "healthy" | "low" | "critical";

export interface AdminOverviewKpis {
  blindbox_orders: number;
  blindbox_ready_to_dispatch: number;
  blindbox_gmv_minor: number;
  marketplace_orders: number;
  marketplace_gmv_minor: number;
  auction_rooms_total: number;
  auction_rooms_live: number;
  auction_lots_total: number;
  auction_lots_active: number;
  auction_bids_total: number;
  auction_orders: number;
  auction_gmv_minor: number;
  combined_gmv_minor: number;
  c2c_gmv_minor: number;
  estimated_decree_117_tax_minor: number;
  blindbox_sku_count: number;
  blindbox_units_on_hand: number;
  blindbox_units_reserved: number;
  blindbox_units_available: number;
  low_stock_sku_count: number;
  listings_pending: number;
  listings_approved: number;
  listings_rejected: number;
  listings_changes_requested: number;
  marketplace_items_active: number;
  marketplace_avg_rating: number;
  marketplace_review_count: number;
  marketplace_avg_cond_score: number;
  journal_posts: number;
  journal_likes: number;
  journal_views: number;
  journal_comments: number;
  journal_subscribers: number;
  total_users: number | null;
  total_audit_events: number | null;
}

export interface AdminChannelRevenuePoint {
  channel_key: string;
  channel: string;
  orders: number;
  gmv_minor: number;
}

export interface AdminOrderStatusPoint {
  status: string;
  count: number;
}

export interface AdminCategoryInventoryPoint {
  category_slug: string;
  category: string;
  items: number;
  stock_units: number;
  avg_price_minor: number;
}

export interface AdminConditionPoint {
  condition_code: string;
  grade: string;
  count: number;
}

export interface AdminSkuStockLevelPoint {
  sku_id: string;
  sku_code: string;
  title: string;
  variant: string | null;
  stock: number;
  on_hand_qty: number;
  reserved_qty: number;
  available_qty: number;
  price_minor: number;
  status: StockHealthLevel;
  sku_status: string;
}

export interface AdminJournalSummaryItem {
  id: string;
  slug: string;
  title: string;
  image_url: string | null;
  view_count: number;
  like_count: number;
  comment_count: number;
  published_at: string | null;
}

export interface AdminOverviewResponse {
  generated_at: string;
  role_scope: string[];
  primary_role: AdminPrimaryRole;
  kpis: AdminOverviewKpis;
  charts: {
    revenue_by_channel: AdminChannelRevenuePoint[];
    orders_by_status: AdminOrderStatusPoint[];
    inventory_by_category: AdminCategoryInventoryPoint[];
    condition_distribution: AdminConditionPoint[];
    sku_stock_levels: AdminSkuStockLevelPoint[];
  };
  journal_summary: AdminJournalSummaryItem[];
}

export interface AdminOrderLineItem {
  sku_id: string;
  sku_code: string;
  title: string;
  unit_price_minor: number;
  quantity: number;
  line_total_minor: number;
}

export interface AdminShipmentSummary {
  shipment_id: string;
  carrier_code: string;
  tracking_number: string;
  status: string;
}

export interface AdminShopOrderItem {
  id: string;
  order_number: string;
  status: string;
  payment_status: string;
  currency_code: string;
  subtotal_minor: number;
  shipping_minor: number;
  discount_minor: number;
  total_minor: number;
  buyer_id: string;
  buyer_name: string;
  buyer_email: string | null;
  shipping_address: Record<string, unknown> | null;
  item_count: number;
  items: AdminOrderLineItem[];
  shipment: AdminShipmentSummary | null;
  placed_at: string | null;
  created_at: string | null;
}

export interface AdminShopOrderListResponse {
  items: AdminShopOrderItem[];
  total: number;
  limit: number;
  offset: number;
  status_counts: Record<string, number>;
}

export interface AdminInventoryItem {
  sku_id: string;
  sku_code: string;
  product_id: string;
  product_title: string;
  variant_label: string | null;
  price_minor: number;
  currency_code: string;
  status: string;
  stock_status: StockHealthLevel;
  on_hand_qty: number;
  reserved_qty: number;
  available_qty: number;
  image_url: string | null;
}

export interface AdminInventoryResponse {
  items: AdminInventoryItem[];
  summary: {
    sku_count: number;
    total_on_hand: number;
    total_reserved: number;
    total_available: number;
    low_stock_count: number;
  };
}

export interface AdminMarketplaceOrderLineItem {
  product_id: string;
  title: string;
  condition_code: string;
  condition_grade: string;
  unit_price_minor: number;
  quantity: number;
  line_total_minor: number;
}

export interface AdminMarketplaceOrderItem {
  id: string;
  order_number: string;
  status: string;
  payment_status: string;
  payment_method: string;
  currency_code: string;
  subtotal_minor: number;
  shipping_minor: number;
  total_minor: number;
  buyer_id: string;
  buyer_name: string;
  buyer_email: string | null;
  shipping_address: Record<string, unknown> | null;
  item_count: number;
  items: AdminMarketplaceOrderLineItem[];
  paid_at: string | null;
  created_at: string | null;
}

export interface AdminMarketplaceOrderListResponse {
  items: AdminMarketplaceOrderItem[];
  total: number;
  limit: number;
  offset: number;
  status_counts: Record<string, number>;
}

export interface AdminListingItem {
  id: string;
  title: string;
  description: string;
  image_url: string | null;
  category_id: string;
  category_name: string;
  category_slug: string;
  seller_profile_id: string;
  seller_name: string;
  seller_display_name: string;
  condition_code: string;
  condition_grade: string;
  defects_disclosure: string | null;
  included_items: string | null;
  provenance_note: string | null;
  asking_price_minor: number | null;
  currency_code: string;
  status: string;
  moderation_status: string;
  moderation_reason: string | null;
  reviewed_by_name: string | null;
  reviewed_at: string | null;
  submitted_at: string | null;
  approved_at: string | null;
  created_at: string | null;
}

export interface AdminListingListResponse {
  items: AdminListingItem[];
  total: number;
  limit: number;
  offset: number;
  counts: {
    all: number;
    pending: number;
    approved: number;
    rejected: number;
    changes_requested: number;
  };
}

export interface AdminAuctionLotOverview {
  lot_id: string;
  room_id: string;
  room_title: string;
  auction_session_id: string;
  listing_id: string;
  position: number;
  title: string;
  category_name: string;
  seller_name: string;
  condition_code: string;
  condition_grade: string;
  image_url: string | null;
  status: string;
  session_status: string;
  starting_bid_minor: number;
  current_bid_minor: number;
  minimum_increment_minor: number;
  bids_count: number;
  callout_count: number;
  product_deposit_minor: number | null;
  winner_name: string | null;
  sold_at: string | null;
}

export interface AdminAuctionRoomOverview {
  room_id: string;
  title: string;
  description: string | null;
  status: string;
  currency_code: string;
  entry_deposit_minor: number;
  entry_deposit_rate_bps: number;
  lot_deposit_rate_bps: number;
  countdown_seconds: number;
  callout_interval_seconds: number;
  current_position: number;
  lot_count: number;
  participant_count: number;
  total_bids: number;
  starts_at: string | null;
  ends_at: string | null;
  active_lot: {
    lot_id: string;
    position: number;
    title: string;
    status: string;
    current_bid_minor: number;
    bids_count: number;
  } | null;
  lots: AdminAuctionLotOverview[];
}

export interface AdminAuctionsOverviewResponse {
  summary: {
    rooms_total: number;
    rooms_live: number;
    rooms_scheduled: number;
    rooms_completed: number;
    lots_total: number;
    lots_sold: number;
    total_bids: number;
    total_participants: number;
    auction_orders_count: number;
    auction_gmv_minor: number;
  };
  rooms: AdminAuctionRoomOverview[];
  lots: AdminAuctionLotOverview[];
}

export interface AdminAuditEventItem {
  id: string;
  actor_user_id: string | null;
  actor_name: string;
  actor_email: string | null;
  action_code: string;
  entity_type: string;
  entity_id: string | null;
  before_data: Record<string, unknown> | null;
  after_data: Record<string, unknown> | null;
  reason: string | null;
  occurred_at: string | null;
}

export interface AdminAuditEventListResponse {
  items: AdminAuditEventItem[];
  total: number;
  limit: number;
  offset: number;
}

export interface AdminUserItem {
  id: string;
  display_name: string;
  email: string;
  account_status: string;
  roles: string[];
  wallet_balance_minor: number;
  wallet_escrow_minor: number;
  available_session_passes: number;
  is_seller: boolean;
  seller_status: string | null;
  created_at: string | null;
}

export interface AdminUserListResponse {
  items: AdminUserItem[];
  total: number;
  limit: number;
  offset: number;
  role_counts: {
    all: number;
    ADMIN: number;
    SHOP_OPERATOR: number;
    MODERATOR: number;
    MEMBER: number;
    [key: string]: number;
  };
}

export interface ReleaseReservationsResponse {
  status: string;
  released_reservations?: number;
  released_units?: number;
  cancelled_orders?: number;
  [key: string]: unknown;
}
