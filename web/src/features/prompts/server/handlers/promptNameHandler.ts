import { z } from "zod";

import {
  deletePromptForApi,
  getPromptForApi,
} from "@/src/features/prompts/server/prompt-api-service";
import { withMiddlewares } from "@/src/features/public-api/server/withMiddlewares";
import { createAuthedProjectAPIRoute } from "@/src/features/public-api/server/createAuthedProjectAPIRoute";
import {
  GetPromptByNameSchema,
  LangfuseNotFoundError,
  PRODUCTION_LABEL,
} from "@langfuse/shared";

// Edventures patch: the proxy in front of Langfuse can leave a folder prompt
// name (`folder/name`) percent-encoded once or twice (%2F, %252F). Decode
// until it is stable (at most 3 rounds) so nested prompt names resolve.
const decodePromptName = (name: string): string => {
  let current = name;
  for (let i = 0; i < 3; i++) {
    try {
      const decoded = decodeURIComponent(current);
      if (decoded === current) break;
      current = decoded;
    } catch {
      break;
    }
  }
  return current;
};

export const promptNameHandler = withMiddlewares({
  GET: createAuthedProjectAPIRoute({
    name: "Get Prompt",
    action: "prompts:read",
    querySchema: GetPromptByNameSchema,
    responseSchema: z.any(),
    allowInAppAgentKey: true,
    isAdminApiKeyAuthAllowed: false,
    rateLimitResource: "prompts",
    fn: async ({ query, auth }) => {
      const { version, label, resolve } = query;
      const promptName = decodePromptName(query.promptName);

      const prompt = await getPromptForApi({
        promptName,
        projectId: auth.scope.projectId,
        version,
        label,
        resolve,
      });

      if (!prompt) {
        let errorMessage = `Prompt not found: '${promptName}'`;

        if (version) {
          errorMessage += ` with version ${version}`;
        } else {
          errorMessage += ` with label '${label ?? PRODUCTION_LABEL}'`;
        }

        throw new LangfuseNotFoundError(errorMessage);
      }

      return {
        ...prompt,
        isActive: prompt.labels.includes(PRODUCTION_LABEL),
      };
    },
  }),
  DELETE: createAuthedProjectAPIRoute({
    name: "Delete Prompt",
    action: "prompts:CUD",
    querySchema: GetPromptByNameSchema,
    responseSchema: z.void(),
    successStatusCode: 204,
    allowInAppAgentKey: true,
    isAdminApiKeyAuthAllowed: false,
    rateLimitResource: "prompts",
    fn: async ({ query, auth, ctx }) => {
      const { version, label } = query;
      const promptName = decodePromptName(query.promptName);

      await deletePromptForApi({
        context: auth.scope,
        promptName,
        version,
        label,
        ctx,
      });
    },
  }),
});
