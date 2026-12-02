import { createRecipeServer } from "./create-recipe-server.ts";

const server = createRecipeServer();

server.listen(3001, "127.0.0.1", () => {
    console.log("Recipe generation API listening on http://127.0.0.1:3001");
});