import { createServer, type ServerResponse } from "node:http";
import {
    recipeGenerationRequestSchema,
} from "../src/schemas/recipe-generation.ts";

import { generateGeminiRecipe } from "./gemini-recipe.ts";

function sendJson(response: ServerResponse, status: number, body: unknown) {
    response.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
    response.end(JSON.stringify(body));
}

export function createRecipeServer(
    generateRecipe: typeof generateGeminiRecipe = generateGeminiRecipe,
) {
    return createServer(async (request, response) => {
        if (request.url !== "/api/recipes/generate") {
            sendJson(response, 404, { error: "Endpoint not found." });
            return;
        }

        if (request.method !== "POST") {
            response.setHeader("Allow", "POST");
            sendJson(response, 405, { error: "Use POST to generate a recipe." });
            return;
        }

        let payload: unknown;

        try {
            request.setEncoding("utf8");
            let body = "";
            for await (const chunk of request) {
                body += chunk;
                if (Buffer.byteLength(body) > 16_384) {
                    sendJson(response, 413, { error: "Request is too large." });
                    return;
                }
            }
            payload = JSON.parse(body);
        } catch {
            sendJson(response, 400, { error: "Invalid JSON." });
            return;
        }

        const input = recipeGenerationRequestSchema.safeParse(payload);

        if (!input.success) {
            sendJson(response, 400, { error: "Invalid recipe generation request." });
            return;
        }

        try {
            const result = await generateRecipe(input.data);
            sendJson(response, 200, result);
        } catch (error) {
            if (error instanceof Error && error.name === "TimeoutError") {
                sendJson(response, 504, {
                    error: "Recipe generation timed out.",
                });
                return;
            }

            console.error(
                "Recipe generation failed:",
                error instanceof Error ? error.name : "Unknown error",
            );
            sendJson(response, 502, { error: "Could not generate a recipe." });
        }
    });
}