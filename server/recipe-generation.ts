import { createServer, type ServerResponse } from "node:http";
import {
    generatedRecipeSchema,
    recipeGenerationRequestSchema,
} from "../src/schemas/recipe-generation.ts";

function sendJson(response: ServerResponse, status: number, body: unknown) {
    response.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
    response.end(JSON.stringify(body));
}

const server = createServer(async (request, response) => {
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

    const recipe = generatedRecipeSchema.safeParse({
        title: "Test recipe",
        servings: input.data.servings,
        preparationTime: 10,
        cookingTime: 15,
        ingredients: input.data.ingredients.map((name) => ({
            name,
            quantity: 1,
            unit: "portion",
        })),
        instructions: [
            "Prepare the selected ingredients.",
            "Serve on individual plates.",
        ],
    });

    if (!recipe.success) {
        sendJson(response, 500, { error: "The generated recipe is incomplete." });
        return;
    }

    sendJson(response, 200, recipe.data);
});

server.listen(3001, "127.0.0.1", () => {
    console.log("Recipe generation API listening on http://127.0.0.1:3001");
});