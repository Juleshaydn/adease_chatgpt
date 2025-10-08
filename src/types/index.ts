/**
 * Type definitions for AdEase ChatGPT App
 */

// User & Session Types
export interface User {
  id: string;
  facebookUserId: string;
  email: string;
  name: string;
  accessToken: string;
  tokenExpiry: number;
  refreshToken?: string;
  createdAt: number;
  updatedAt: number;
}

export interface Session {
  id: string;
  userId: string;
  conversationState: ConversationState;
  createdAt: number;
  updatedAt: number;
}

// Conversation State Management
export interface ConversationState {
  step: ConversationStep;
  data: {
    selectedAdAccountId?: string;
    campaignDraft?: CampaignDraft;
    adSetDraft?: AdSetDraft;
    creativeDraft?: CreativeDraft;
  };
}

export enum ConversationStep {
  INITIAL = 'initial',
  AUTH_REQUIRED = 'auth_required',
  SELECT_AD_ACCOUNT = 'select_ad_account',
  CREATE_CAMPAIGN = 'create_campaign',
  CREATE_ADSET = 'create_adset',
  CREATE_CREATIVE = 'create_creative',
  CREATE_AD = 'create_ad',
  COMPLETE = 'complete',
}

// Campaign Types
export interface CampaignDraft {
  name: string;
  objective: CampaignObjective;
  status: AdStatus;
  specialAdCategories?: string[];
  buyingType?: string;
  spendCap?: number;
}

export enum CampaignObjective {
  OUTCOME_AWARENESS = 'OUTCOME_AWARENESS',
  OUTCOME_ENGAGEMENT = 'OUTCOME_ENGAGEMENT',
  OUTCOME_LEADS = 'OUTCOME_LEADS',
  OUTCOME_SALES = 'OUTCOME_SALES',
  OUTCOME_TRAFFIC = 'OUTCOME_TRAFFIC',
  OUTCOME_APP_PROMOTION = 'OUTCOME_APP_PROMOTION',
}

export enum AdStatus {
  ACTIVE = 'ACTIVE',
  PAUSED = 'PAUSED',
  DELETED = 'DELETED',
  ARCHIVED = 'ARCHIVED',
}

// Ad Set Types
export interface AdSetDraft {
  name: string;
  campaignId: string;
  dailyBudget?: number;
  lifetimeBudget?: number;
  billingEvent: BillingEvent;
  optimizationGoal: OptimizationGoal;
  bidAmount?: number;
  targeting: Targeting;
  status: AdStatus;
  startTime?: string;
  endTime?: string;
}

export enum BillingEvent {
  IMPRESSIONS = 'IMPRESSIONS',
  LINK_CLICKS = 'LINK_CLICKS',
  APP_INSTALLS = 'APP_INSTALLS',
  VIDEO_VIEWS = 'VIDEO_VIEWS',
}

export enum OptimizationGoal {
  REACH = 'REACH',
  LINK_CLICKS = 'LINK_CLICKS',
  IMPRESSIONS = 'IMPRESSIONS',
  LANDING_PAGE_VIEWS = 'LANDING_PAGE_VIEWS',
  POST_ENGAGEMENT = 'POST_ENGAGEMENT',
  CONVERSATIONS = 'CONVERSATIONS',
  VALUE = 'VALUE',
}

export interface Targeting {
  geo_locations?: {
    countries?: string[];
    regions?: Array<{ key: string }>;
    cities?: Array<{ key: string }>;
  };
  interests?: Array<{ id: string; name?: string }>;
  age_min?: number;
  age_max?: number;
  genders?: number[]; // 1 = male, 2 = female
  locales?: number[];
  publisher_platforms?: string[];
  facebook_positions?: string[];
  device_platforms?: string[];
}

// Creative Types
export interface CreativeDraft {
  name: string;
  pageId: string;
  objectStorySpec?: ObjectStorySpec;
  imageHash?: string;
  imageUrl?: string;
  videoId?: string;
}

export interface ObjectStorySpec {
  page_id: string;
  link_data?: {
    call_to_action?: {
      type: CallToActionType;
      value?: {
        link?: string;
        app_link?: string;
      };
    };
    message?: string;
    link?: string;
    image_hash?: string;
    picture?: string;
    name?: string;
    description?: string;
  };
  video_data?: {
    video_id: string;
    message?: string;
    call_to_action?: {
      type: CallToActionType;
      value?: {
        link?: string;
      };
    };
  };
}

export enum CallToActionType {
  LEARN_MORE = 'LEARN_MORE',
  SHOP_NOW = 'SHOP_NOW',
  SIGN_UP = 'SIGN_UP',
  BOOK_TRAVEL = 'BOOK_TRAVEL',
  DOWNLOAD = 'DOWNLOAD',
  GET_QUOTE = 'GET_QUOTE',
  SUBSCRIBE = 'SUBSCRIBE',
  APPLY_NOW = 'APPLY_NOW',
  CONTACT_US = 'CONTACT_US',
}

// Ad Types
export interface AdDraft {
  name: string;
  adsetId: string;
  creative: {
    creative_id: string;
  };
  status: AdStatus;
}

// Facebook API Response Types
export interface FacebookAdAccount {
  id: string;
  account_id: string;
  name: string;
  currency: string;
  timezone_name: string;
  account_status: number;
}

export interface FacebookCampaignResponse {
  id: string;
  name?: string;
  objective?: string;
  status?: string;
}

export interface FacebookAdSetResponse {
  id: string;
  name?: string;
  campaign_id?: string;
  status?: string;
}

export interface FacebookCreativeResponse {
  id: string;
  name?: string;
}

export interface FacebookAdResponse {
  id: string;
  name?: string;
  adset_id?: string;
  creative?: { id: string };
  status?: string;
}

export interface FacebookImageUploadResponse {
  images: {
    [filename: string]: {
      hash: string;
      url?: string;
    };
  };
}

export interface FacebookError {
  error: {
    message: string;
    type: string;
    code: number;
    error_subcode?: number;
    error_user_title?: string;
    error_user_msg?: string;
    fbtrace_id: string;
  };
}

// ChatGPT Function Call Types
export interface ChatGPTFunction {
  name: string;
  description: string;
  parameters: {
    type: 'object';
    properties: Record<string, any>;
    required: string[];
  };
}

export interface FunctionCallRequest {
  userId: string;
  sessionId: string;
  functionName: string;
  parameters: Record<string, any>;
}

export interface FunctionCallResponse {
  success: boolean;
  data?: any;
  error?: string;
  message?: string;
}

