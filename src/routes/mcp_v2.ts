/**
 * MCP (Model Context Protocol) endpoint - Restructured for ChatGPT App SDK
 * Clean implementation with proper user session management
 */
import express, { Request, Response } from 'express';
import { Tool } from '@modelcontextprotocol/sdk/types.js';
import FacebookMarketingService from '../services/facebookMarketing';
import UserSessionService, { ChatGPTUserContext } from '../services/userSession';
import logger from '../utils/logger';
import config from '../config';

const router = express.Router();
const BASE_URL = 'https://dbebc2215f2f.ngrok-free.app';

// Define MCP tools
const tools: Tool[] = [
  {
    name: 'connect_facebook',
    description: 'Get the link to connect your Facebook account. Use this first to set up your account connection.',
    inputSchema: {
      type: 'object',
      properties: {},
      required: [],
    },
  },
  {
    name: 'list_ad_accounts',
    description: 'List all Facebook ad accounts the authenticated user has access to',
    inputSchema: {
      type: 'object',
      properties: {},
      required: [],
    },
  },
  {
    name: 'get_pages',
    description: 'Get Facebook pages the user manages (needed for creating ad creatives)',
    inputSchema: {
      type: 'object',
      properties: {},
      required: [],
    },
  },
  {
    name: 'create_campaign',
    description: 'Create a new Facebook advertising campaign',
    inputSchema: {
      type: 'object',
      properties: {
        ad_account_id: {
          type: 'string',
          description: 'The Facebook ad account ID (format: act_XXXXXXXXX)',
        },
        name: {
          type: 'string',
          description: 'Campaign name',
        },
        objective: {
          type: 'string',
          enum: [
            'OUTCOME_AWARENESS',
            'OUTCOME_ENGAGEMENT',
            'OUTCOME_LEADS',
            'OUTCOME_SALES',
            'OUTCOME_TRAFFIC',
            'OUTCOME_APP_PROMOTION',
          ],
          description: 'Campaign objective - what you want to achieve',
        },
        status: {
          type: 'string',
          enum: ['ACTIVE', 'PAUSED'],
          description: 'Campaign status - always start PAUSED to review before launching',
        },
      },
      required: ['ad_account_id', 'name', 'objective'],
    },
  },
  {
    name: 'update_status',
    description: 'Update the status of a campaign, ad set, or ad (pause, activate, delete)',
    inputSchema: {
      type: 'object',
      properties: {
        object_id: {
          type: 'string',
          description: 'The ID of the campaign, ad set, or ad to update',
        },
        status: {
          type: 'string',
          enum: ['ACTIVE', 'PAUSED', 'DELETED', 'ARCHIVED'],
          description: 'New status',
        },
      },
      required: ['object_id', 'status'],
    },
  },
];

/**
 * MCP Initialize - Advertise server capabilities
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const { method, params } = req.body;

    logger.info('MCP request', { method });

    switch (method) {
      case 'initialize':
        return res.json({
          protocolVersion: '2024-11-05',
          serverInfo: {
            name: 'AdEase Facebook Ads Manager',
            version: '1.0.0',
          },
          capabilities: {
            tools: {},
          },
          instructions: 'This connector helps you create and manage Facebook advertising campaigns. Use connect_facebook tool first to link your Facebook account.',
        });

      case 'tools/list':
        return res.json({
          tools: tools,
        });

      case 'tools/call':
        return await handleToolCall(req, res);

      default:
        return res.status(400).json({
          error: {
            code: -32601,
            message: `Method not found: ${method}`,
          },
        });
    }
  } catch (error: any) {
    logger.error('MCP error', { error: error.message });
    res.status(500).json({
      error: {
        code: -32603,
        message: error.message || 'Internal error',
      },
    });
  }
});

/**
 * Handle tool execution
 */
async function handleToolCall(req: Request, res: Response): Promise<Response> {
  const { params } = req.body;
  const toolName = params.name;
  const toolArgs = params.arguments || {};

  // Extract user context from headers
  const userContext = UserSessionService.extractUserContext(req.headers);

  logger.info('Tool call', { tool: toolName, userId: userContext.userId });

  try {
    let result: any;

    switch (toolName) {
      case 'connect_facebook':
        result = await handleConnectFacebook();
        break;

      case 'list_ad_accounts':
        result = await handleListAdAccounts(userContext);
        break;

      case 'get_pages':
        result = await handleGetPages(userContext);
        break;

      case 'create_campaign':
        result = await handleCreateCampaign(userContext, toolArgs);
        break;

      case 'update_status':
        result = await handleUpdateStatus(userContext, toolArgs);
        break;

      default:
        throw new Error(`Unknown tool: ${toolName}`);
    }

    return res.json({
      content: [
        {
          type: 'text',
          text: result,
        },
      ],
    });
  } catch (error: any) {
    logger.error('Tool execution error', { tool: toolName, error: error.message });

    return res.json({
      content: [
        {
          type: 'text',
          text: `❌ **Error**: ${error.message}`,
        },
      ],
      isError: true,
    });
  }
}

/**
 * Tool: connect_facebook
 */
async function handleConnectFacebook(): Promise<string> {
  return UserSessionService.getAuthenticationInstructions(BASE_URL);
}

/**
 * Tool: list_ad_accounts
 */
async function handleListAdAccounts(context: ChatGPTUserContext): Promise<string> {
  const authResult = await UserSessionService.getAuthenticatedUser(context);

  if (!authResult) {
    return UserSessionService.getAuthenticationInstructions(BASE_URL);
  }

  const { accessToken } = authResult;
  const marketingService = new FacebookMarketingService(accessToken);
  const adAccounts = await marketingService.getAdAccounts();

  if (adAccounts.length === 0) {
    return `📊 **No Ad Accounts Found**

You don't have any Facebook ad accounts yet. Create one in Facebook Business Manager first.`;
  }

  let response = `📊 **Your Facebook Ad Accounts** (${adAccounts.length} found)\n\n`;

  adAccounts.forEach((account, index) => {
    response += `**${index + 1}. ${account.name}**\n`;
    response += `   - Account ID: \`${account.id}\`\n`;
    response += `   - Currency: ${account.currency}\n`;
    response += `   - Status: ${account.account_status === 1 ? '✅ Active' : '⚠️ Inactive'}\n\n`;
  });

  response += `\n💡 **Tip**: Use these account IDs when creating campaigns. For example: "Create a campaign using account ${adAccounts[0].id}"`;

  return response;
}

/**
 * Tool: get_pages
 */
async function handleGetPages(context: ChatGPTUserContext): Promise<string> {
  const authResult = await UserSessionService.getAuthenticatedUser(context);

  if (!authResult) {
    return UserSessionService.getAuthenticationInstructions(BASE_URL);
  }

  const { accessToken } = authResult;
  const marketingService = new FacebookMarketingService(accessToken);
  const pages = await marketingService.getPages();

  if (pages.length === 0) {
    return `📄 **No Facebook Pages Found**

You need a Facebook page to create ad creatives. Create one in Facebook first.`;
  }

  let response = `📄 **Your Facebook Pages** (${pages.length} found)\n\n`;

  pages.forEach((page, index) => {
    response += `**${index + 1}. ${page.name}**\n`;
    response += `   - Page ID: \`${page.id}\`\n\n`;
  });

  response += `\n💡 **Tip**: You'll need a page ID when creating ad creatives.`;

  return response;
}

/**
 * Tool: create_campaign
 */
async function handleCreateCampaign(
  context: ChatGPTUserContext,
  args: any
): Promise<string> {
  const authResult = await UserSessionService.getAuthenticatedUser(context);

  if (!authResult) {
    return UserSessionService.getAuthenticationInstructions(BASE_URL);
  }

  const { accessToken } = authResult;
  const marketingService = new FacebookMarketingService(accessToken);

  const campaign = await marketingService.createCampaign(args.ad_account_id, {
    name: args.name,
    objective: args.objective,
    status: args.status || 'PAUSED',
    specialAdCategories: args.special_ad_categories || [],
  });

  return `✅ **Campaign Created Successfully!**

**Campaign Details:**
- Name: **${args.name}**
- Campaign ID: \`${campaign.id}\`
- Objective: ${args.objective.replace('OUTCOME_', '')}
- Status: ${args.status || 'PAUSED'} ${(args.status || 'PAUSED') === 'PAUSED' ? '(Ready for review)' : '(Live!)'}
- Ad Account: \`${args.ad_account_id}\`

**Next Steps:**
1. Create an ad set for this campaign
2. Create ad creatives
3. Create ads
4. Review and activate when ready

💡 **Tip**: Say "Create an ad set for campaign ${campaign.id}" to continue!`;
}

/**
 * Tool: update_status
 */
async function handleUpdateStatus(
  context: ChatGPTUserContext,
  args: any
): Promise<string> {
  const authResult = await UserSessionService.getAuthenticatedUser(context);

  if (!authResult) {
    return UserSessionService.getAuthenticationInstructions(BASE_URL);
  }

  const { accessToken } = authResult;
  const marketingService = new FacebookMarketingService(accessToken);

  await marketingService.updateStatus(args.object_id, args.status);

  const statusEmoji = args.status === 'ACTIVE' ? '✅' : args.status === 'PAUSED' ? '⏸️' : '🗑️';

  return `${statusEmoji} **Status Updated Successfully!**

Object ID: \`${args.object_id}\`
New Status: **${args.status}**

${args.status === 'ACTIVE' ? '🚀 Your campaign is now live and running!' : ''}
${args.status === 'PAUSED' ? '⏸️ Your campaign is now paused. Activate it when ready.' : ''}
${args.status === 'DELETED' ? '🗑️ Object has been deleted.' : ''}`;
}

export default router;

