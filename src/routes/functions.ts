/**
 * ChatGPT function call routes
 * These endpoints are called by the ChatGPT App SDK
 */
import express, { Response } from 'express';
import { authenticateUser, AuthenticatedRequest } from '../middleware/auth';
import { getFacebookAuthService } from '../services/facebookAuth';
import FacebookMarketingService from '../services/facebookMarketing';
import { getDatabase } from '../models/database';
import logger from '../utils/logger';
import { ConversationStep } from '../types';

const router = express.Router();

/**
 * POST /functions/connect_facebook
 * Generate Facebook connection URL
 */
router.post('/connect_facebook', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const sessionId = req.body.session_id as string;
    const authService = getFacebookAuthService();
    const { url, state } = authService.generateAuthUrl(sessionId);

    res.json({
      success: true,
      data: {
        authUrl: url,
        message: 'Please click the link to connect your Facebook account',
      },
    });
  } catch (error: any) {
    logger.error('Error in connect_facebook', { error: error.message });
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * POST /functions/list_ad_accounts
 * Get user's Facebook ad accounts
 */
router.post('/list_ad_accounts', authenticateUser, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const authService = getFacebookAuthService();
    const accessToken = authService.getDecryptedToken(req.user);
    
    const marketingService = new FacebookMarketingService(accessToken);
    const adAccounts = await marketingService.getAdAccounts();

    res.json({
      success: true,
      data: {
        adAccounts: adAccounts.map(acc => ({
          id: acc.id,
          accountId: acc.account_id,
          name: acc.name,
          currency: acc.currency,
          status: acc.account_status,
        })),
      },
    });
  } catch (error: any) {
    logger.error('Error in list_ad_accounts', { error: error.message });
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * POST /functions/create_campaign
 * Create a new Facebook ad campaign
 */
router.post('/create_campaign', authenticateUser, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { ad_account_id, name, objective, status, special_ad_categories } = req.body;

    if (!ad_account_id || !name || !objective) {
      return res.status(400).json({
        success: false,
        error: 'Missing required parameters: ad_account_id, name, objective',
      });
    }

    const authService = getFacebookAuthService();
    const accessToken = authService.getDecryptedToken(req.user);
    
    const marketingService = new FacebookMarketingService(accessToken);
    const campaign = await marketingService.createCampaign(ad_account_id, {
      name,
      objective,
      status: status || 'PAUSED',
      specialAdCategories: special_ad_categories,
    });

    // Update session state
    if (req.session) {
      const db = getDatabase();
      req.session.conversationState.step = ConversationStep.CREATE_ADSET;
      req.session.conversationState.data.campaignDraft = { name, objective, status };
      req.session.conversationState.data.selectedAdAccountId = ad_account_id;
      db.updateSession(req.session.id, req.session.conversationState);
    }

    res.json({
      success: true,
      data: {
        campaignId: campaign.id,
        message: `Campaign "${name}" created successfully!`,
      },
    });
  } catch (error: any) {
    logger.error('Error in create_campaign', { error: error.message });
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * POST /functions/create_adset
 * Create a new ad set
 */
router.post('/create_adset', authenticateUser, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const {
      ad_account_id,
      campaign_id,
      name,
      daily_budget,
      billing_event,
      optimization_goal,
      targeting,
      status,
    } = req.body;

    if (!ad_account_id || !campaign_id || !name || !targeting) {
      return res.status(400).json({
        success: false,
        error: 'Missing required parameters',
      });
    }

    const authService = getFacebookAuthService();
    const accessToken = authService.getDecryptedToken(req.user);
    
    const marketingService = new FacebookMarketingService(accessToken);
    const adSet = await marketingService.createAdSet(ad_account_id, {
      name,
      campaignId: campaign_id,
      dailyBudget: daily_budget,
      billingEvent: billing_event || 'IMPRESSIONS',
      optimizationGoal: optimization_goal || 'REACH',
      targeting,
      status: status || 'PAUSED',
    });

    // Update session state
    if (req.session) {
      const db = getDatabase();
      req.session.conversationState.step = ConversationStep.CREATE_CREATIVE;
      db.updateSession(req.session.id, req.session.conversationState);
    }

    res.json({
      success: true,
      data: {
        adSetId: adSet.id,
        message: `Ad Set "${name}" created successfully!`,
      },
    });
  } catch (error: any) {
    logger.error('Error in create_adset', { error: error.message });
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * POST /functions/upload_image
 * Upload image for ad creative
 */
router.post('/upload_image', authenticateUser, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { ad_account_id, image_url, file_name } = req.body;

    if (!ad_account_id || !image_url) {
      return res.status(400).json({
        success: false,
        error: 'Missing required parameters: ad_account_id, image_url',
      });
    }

    const authService = getFacebookAuthService();
    const accessToken = authService.getDecryptedToken(req.user);
    
    const marketingService = new FacebookMarketingService(accessToken);
    const imageHash = await marketingService.uploadImage(ad_account_id, image_url, file_name);

    res.json({
      success: true,
      data: {
        imageHash,
        message: 'Image uploaded successfully!',
      },
    });
  } catch (error: any) {
    logger.error('Error in upload_image', { error: error.message });
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * POST /functions/create_creative
 * Create ad creative
 */
router.post('/create_creative', authenticateUser, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { ad_account_id, name, page_id, object_story_spec } = req.body;

    if (!ad_account_id || !name || !page_id) {
      return res.status(400).json({
        success: false,
        error: 'Missing required parameters: ad_account_id, name, page_id',
      });
    }

    const authService = getFacebookAuthService();
    const accessToken = authService.getDecryptedToken(req.user);
    
    const marketingService = new FacebookMarketingService(accessToken);
    const creative = await marketingService.createAdCreative(ad_account_id, {
      name,
      pageId: page_id,
      objectStorySpec: object_story_spec,
    });

    // Update session state
    if (req.session) {
      const db = getDatabase();
      req.session.conversationState.step = ConversationStep.CREATE_AD;
      db.updateSession(req.session.id, req.session.conversationState);
    }

    res.json({
      success: true,
      data: {
        creativeId: creative.id,
        message: `Creative "${name}" created successfully!`,
      },
    });
  } catch (error: any) {
    logger.error('Error in create_creative', { error: error.message });
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * POST /functions/create_ad
 * Create ad (attach creative to ad set)
 */
router.post('/create_ad', authenticateUser, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { ad_account_id, name, adset_id, creative_id, status } = req.body;

    if (!ad_account_id || !name || !adset_id || !creative_id) {
      return res.status(400).json({
        success: false,
        error: 'Missing required parameters: ad_account_id, name, adset_id, creative_id',
      });
    }

    const authService = getFacebookAuthService();
    const accessToken = authService.getDecryptedToken(req.user);
    
    const marketingService = new FacebookMarketingService(accessToken);
    const ad = await marketingService.createAd(ad_account_id, {
      name,
      adsetId: adset_id,
      creative: { creative_id },
      status: status || 'PAUSED',
    });

    // Update session state
    if (req.session) {
      const db = getDatabase();
      req.session.conversationState.step = ConversationStep.COMPLETE;
      db.updateSession(req.session.id, req.session.conversationState);
    }

    res.json({
      success: true,
      data: {
        adId: ad.id,
        message: `Ad "${name}" created successfully! Your campaign is ready.`,
      },
    });
  } catch (error: any) {
    logger.error('Error in create_ad', { error: error.message });
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * POST /functions/get_insights
 * Get campaign/ad set/ad insights
 */
router.post('/get_insights', authenticateUser, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { object_id, date_preset } = req.body;

    if (!object_id) {
      return res.status(400).json({
        success: false,
        error: 'Missing required parameter: object_id',
      });
    }

    const authService = getFacebookAuthService();
    const accessToken = authService.getDecryptedToken(req.user);
    
    const marketingService = new FacebookMarketingService(accessToken);
    const insights = await marketingService.getCampaignInsights(object_id, date_preset);

    res.json({
      success: true,
      data: {
        insights,
      },
    });
  } catch (error: any) {
    logger.error('Error in get_insights', { error: error.message });
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * POST /functions/update_status
 * Update campaign/ad set/ad status
 */
router.post('/update_status', authenticateUser, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { object_id, status } = req.body;

    if (!object_id || !status) {
      return res.status(400).json({
        success: false,
        error: 'Missing required parameters: object_id, status',
      });
    }

    const authService = getFacebookAuthService();
    const accessToken = authService.getDecryptedToken(req.user);
    
    const marketingService = new FacebookMarketingService(accessToken);
    await marketingService.updateStatus(object_id, status);

    res.json({
      success: true,
      data: {
        message: `Status updated to ${status} successfully!`,
      },
    });
  } catch (error: any) {
    logger.error('Error in update_status', { error: error.message });
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * POST /functions/get_pages
 * Get user's Facebook pages
 */
router.post('/get_pages', authenticateUser, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const authService = getFacebookAuthService();
    const accessToken = authService.getDecryptedToken(req.user);
    
    const marketingService = new FacebookMarketingService(accessToken);
    const pages = await marketingService.getPages();

    res.json({
      success: true,
      data: {
        pages,
      },
    });
  } catch (error: any) {
    logger.error('Error in get_pages', { error: error.message });
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

export default router;

