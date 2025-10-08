/**
 * Facebook Marketing API service
 * Handles campaign, ad set, creative, and ad creation/management
 */
import axios, { AxiosInstance } from 'axios';
import config from '../config';
import logger, { logFacebookApiCall, logFacebookApiError } from '../utils/logger';
import {
  FacebookAdAccount,
  FacebookCampaignResponse,
  FacebookAdSetResponse,
  FacebookCreativeResponse,
  FacebookAdResponse,
  FacebookImageUploadResponse,
  FacebookError,
  CampaignDraft,
  AdSetDraft,
  CreativeDraft,
  AdDraft,
} from '../types';

export class FacebookMarketingService {
  private client: AxiosInstance;

  constructor(accessToken: string) {
    this.client = axios.create({
      baseURL: config.facebook.graphApi,
      params: {
        access_token: accessToken,
      },
      timeout: 30000,
    });

    // Add response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.data?.error) {
          const fbError: FacebookError = error.response.data;
          logger.error('Facebook API Error', {
            code: fbError.error.code,
            type: fbError.error.type,
            message: fbError.error.message,
            subcode: fbError.error.error_subcode,
          });
        }
        return Promise.reject(error);
      }
    );
  }

  /**
   * Get user's ad accounts
   */
  async getAdAccounts(): Promise<FacebookAdAccount[]> {
    logFacebookApiCall('/me/adaccounts', 'GET');

    try {
      const response = await this.client.get('/me/adaccounts', {
        params: {
          fields: 'id,account_id,name,currency,timezone_name,account_status',
        },
      });

      const accounts = response.data.data || [];
      logger.info('Retrieved ad accounts', { count: accounts.length });
      
      return accounts;
    } catch (error: any) {
      logFacebookApiError('/me/adaccounts', error);
      throw this.handleError(error, 'Failed to get ad accounts');
    }
  }

  /**
   * Get specific ad account details
   */
  async getAdAccount(adAccountId: string): Promise<FacebookAdAccount> {
    const accountId = this.formatAdAccountId(adAccountId);
    logFacebookApiCall(`/${accountId}`, 'GET');

    try {
      const response = await this.client.get(`/${accountId}`, {
        params: {
          fields: 'id,account_id,name,currency,timezone_name,account_status',
        },
      });

      return response.data;
    } catch (error: any) {
      logFacebookApiError(`/${accountId}`, error);
      throw this.handleError(error, 'Failed to get ad account details');
    }
  }

  /**
   * Create a campaign
   */
  async createCampaign(
    adAccountId: string,
    campaign: CampaignDraft
  ): Promise<FacebookCampaignResponse> {
    const accountId = this.formatAdAccountId(adAccountId);
    logFacebookApiCall(`/${accountId}/campaigns`, 'POST', undefined, adAccountId);

    try {
      const payload: any = {
        name: campaign.name,
        objective: campaign.objective,
        status: campaign.status,
        special_ad_categories: campaign.specialAdCategories || [],
      };

      if (campaign.buyingType) {
        payload.buying_type = campaign.buyingType;
      }

      if (campaign.spendCap) {
        payload.spend_cap = campaign.spendCap;
      }

      const response = await this.client.post(`/${accountId}/campaigns`, payload);

      logger.info('Created campaign', {
        campaignId: response.data.id,
        name: campaign.name,
      });

      return response.data;
    } catch (error: any) {
      logFacebookApiError(`/${accountId}/campaigns`, error);
      throw this.handleError(error, 'Failed to create campaign');
    }
  }

  /**
   * Create an ad set
   */
  async createAdSet(
    adAccountId: string,
    adSet: AdSetDraft
  ): Promise<FacebookAdSetResponse> {
    const accountId = this.formatAdAccountId(adAccountId);
    logFacebookApiCall(`/${accountId}/adsets`, 'POST', undefined, adAccountId);

    try {
      const payload: any = {
        name: adSet.name,
        campaign_id: adSet.campaignId,
        billing_event: adSet.billingEvent,
        optimization_goal: adSet.optimizationGoal,
        targeting: adSet.targeting,
        status: adSet.status,
      };

      // Budget (either daily or lifetime, not both)
      if (adSet.dailyBudget) {
        payload.daily_budget = adSet.dailyBudget;
      } else if (adSet.lifetimeBudget) {
        payload.lifetime_budget = adSet.lifetimeBudget;
      }

      // Bid amount (optional)
      if (adSet.bidAmount) {
        payload.bid_amount = adSet.bidAmount;
      }

      // Schedule
      if (adSet.startTime) {
        payload.start_time = adSet.startTime;
      }
      if (adSet.endTime) {
        payload.end_time = adSet.endTime;
      }

      const response = await this.client.post(`/${accountId}/adsets`, payload);

      logger.info('Created ad set', {
        adSetId: response.data.id,
        name: adSet.name,
        campaignId: adSet.campaignId,
      });

      return response.data;
    } catch (error: any) {
      logFacebookApiError(`/${accountId}/adsets`, error);
      throw this.handleError(error, 'Failed to create ad set');
    }
  }

  /**
   * Upload image for ad creative
   */
  async uploadImage(
    adAccountId: string,
    imageUrl: string,
    fileName: string = 'ad_image.jpg'
  ): Promise<string> {
    const accountId = this.formatAdAccountId(adAccountId);
    logFacebookApiCall(`/${accountId}/adimages`, 'POST', undefined, adAccountId);

    try {
      // Download image if it's a URL
      let imageData: Buffer;
      
      if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
        const imageResponse = await axios.get(imageUrl, {
          responseType: 'arraybuffer',
        });
        imageData = Buffer.from(imageResponse.data);
      } else {
        // Assume it's a base64 string or file path
        throw new Error('Only HTTP/HTTPS image URLs are supported currently');
      }

      // Upload to Facebook
      const FormData = require('form-data');
      const formData = new FormData();
      formData.append('filename', imageData, fileName);

      const response = await this.client.post(
        `/${accountId}/adimages`,
        formData,
        {
          headers: formData.getHeaders(),
        }
      );

      const uploadResult: FacebookImageUploadResponse = response.data;
      const imageHash = uploadResult.images[fileName]?.hash;

      if (!imageHash) {
        throw new Error('No image hash returned from Facebook');
      }

      logger.info('Uploaded image', {
        imageHash,
        fileName,
      });

      return imageHash;
    } catch (error: any) {
      logFacebookApiError(`/${accountId}/adimages`, error);
      throw this.handleError(error, 'Failed to upload image');
    }
  }

  /**
   * Create ad creative
   */
  async createAdCreative(
    adAccountId: string,
    creative: CreativeDraft
  ): Promise<FacebookCreativeResponse> {
    const accountId = this.formatAdAccountId(adAccountId);
    logFacebookApiCall(`/${accountId}/adcreatives`, 'POST', undefined, adAccountId);

    try {
      const payload: any = {
        name: creative.name,
      };

      // Use provided object_story_spec or build it
      if (creative.objectStorySpec) {
        payload.object_story_spec = creative.objectStorySpec;
      } else {
        // Build a basic link_data creative
        payload.object_story_spec = {
          page_id: creative.pageId,
          link_data: {
            image_hash: creative.imageHash,
            link: '', // Should be provided in objectStorySpec
            message: '', // Should be provided in objectStorySpec
          },
        };
      }

      const response = await this.client.post(`/${accountId}/adcreatives`, payload);

      logger.info('Created ad creative', {
        creativeId: response.data.id,
        name: creative.name,
      });

      return response.data;
    } catch (error: any) {
      logFacebookApiError(`/${accountId}/adcreatives`, error);
      throw this.handleError(error, 'Failed to create ad creative');
    }
  }

  /**
   * Create ad (attach creative to ad set)
   */
  async createAd(
    adAccountId: string,
    ad: AdDraft
  ): Promise<FacebookAdResponse> {
    const accountId = this.formatAdAccountId(adAccountId);
    logFacebookApiCall(`/${accountId}/ads`, 'POST', undefined, adAccountId);

    try {
      const payload = {
        name: ad.name,
        adset_id: ad.adsetId,
        creative: ad.creative,
        status: ad.status,
      };

      const response = await this.client.post(`/${accountId}/ads`, payload);

      logger.info('Created ad', {
        adId: response.data.id,
        name: ad.name,
        adSetId: ad.adsetId,
      });

      return response.data;
    } catch (error: any) {
      logFacebookApiError(`/${accountId}/ads`, error);
      throw this.handleError(error, 'Failed to create ad');
    }
  }

  /**
   * Get campaign insights/performance
   */
  async getCampaignInsights(
    campaignId: string,
    datePreset: string = 'last_7d'
  ): Promise<any> {
    logFacebookApiCall(`/${campaignId}/insights`, 'GET');

    try {
      const response = await this.client.get(`/${campaignId}/insights`, {
        params: {
          date_preset: datePreset,
          fields: 'impressions,clicks,spend,cpc,cpm,ctr,reach',
        },
      });

      return response.data.data || [];
    } catch (error: any) {
      logFacebookApiError(`/${campaignId}/insights`, error);
      throw this.handleError(error, 'Failed to get campaign insights');
    }
  }

  /**
   * Update object status (campaign, ad set, or ad)
   */
  async updateStatus(objectId: string, status: string): Promise<any> {
    logFacebookApiCall(`/${objectId}`, 'POST');

    try {
      const response = await this.client.post(`/${objectId}`, {
        status: status,
      });

      logger.info('Updated object status', { objectId, status });

      return response.data;
    } catch (error: any) {
      logFacebookApiError(`/${objectId}`, error);
      throw this.handleError(error, 'Failed to update status');
    }
  }

  /**
   * Get user's Facebook pages
   */
  async getPages(): Promise<Array<{ id: string; name: string }>> {
    logFacebookApiCall('/me/accounts', 'GET');

    try {
      const response = await this.client.get('/me/accounts', {
        params: {
          fields: 'id,name,access_token',
        },
      });

      const pages = response.data.data || [];
      logger.info('Retrieved pages', { count: pages.length });

      return pages.map((page: any) => ({
        id: page.id,
        name: page.name,
      }));
    } catch (error: any) {
      logFacebookApiError('/me/accounts', error);
      throw this.handleError(error, 'Failed to get pages');
    }
  }

  /**
   * Helper: Format ad account ID (ensure it has act_ prefix)
   */
  private formatAdAccountId(adAccountId: string): string {
    if (adAccountId.startsWith('act_')) {
      return adAccountId;
    }
    return `act_${adAccountId}`;
  }

  /**
   * Helper: Handle and format errors
   */
  private handleError(error: any, defaultMessage: string): Error {
    if (error.response?.data?.error) {
      const fbError: FacebookError = error.response.data;
      
      // Check for specific error types
      if (fbError.error.code === 190) {
        return new Error('Invalid or expired access token. Please reconnect your Facebook account.');
      }
      
      if (fbError.error.code === 100) {
        return new Error(`Invalid parameter: ${fbError.error.message}`);
      }

      if (fbError.error.code === 80004) {
        return new Error('API rate limit exceeded. Please try again later.');
      }

      // Use user-friendly message if available
      if (fbError.error.error_user_msg) {
        return new Error(fbError.error.error_user_msg);
      }

      return new Error(`${defaultMessage}: ${fbError.error.message}`);
    }

    return new Error(`${defaultMessage}: ${error.message}`);
  }
}

export default FacebookMarketingService;

