import { expect, test } from "@playwright/test";

test("cadastra, autentica, pesquisa, avalia, favorita e encerra sessão", async ({
  page,
  context,
}) => {
  const email = `e2e-${Date.now()}@example.test`;
  const senha = "senha-e2e-segura";

  await page.goto("/cadastro");
  await page.getByLabel("Nome de usuário").fill("Pessoa E2E");
  await page.getByRole("button", { name: "Próximo" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Próximo" }).click();
  await page.getByLabel("Senha").fill(senha);
  await page.getByRole("button", { name: "Próximo" }).click();
  await page.getByLabel("Confirme sua senha").fill(senha);
  await page.getByRole("button", { name: "Cadastrar-se" }).click();
  await page.getByRole("button", { name: "OK" }).click();
  await expect(page).toHaveURL(/\/login$/);

  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Próximo" }).click();
  await page.getByLabel("Senha").fill(senha);
  await page.getByRole("button", { name: "Iniciar Sessão" }).click();
  await page.getByRole("button", { name: "OK" }).click();
  await expect(page).toHaveURL(/\/home$/);

  await page.goto("/pesquisa?busca=Filme%20E2E&tipo=filme");
  await page.getByRole("link", { name: "Ver detalhes de Filme E2E" }).click();
  await expect(page.getByRole("heading", { name: "Filme E2E" })).toBeVisible();

  await page.getByRole("button", { name: "Avaliar" }).click();
  await page.getByRole("slider", { name: "Nota" }).press("End");
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(
    page.getByRole("button", { name: "Editar avaliação" }),
  ).toBeVisible();

  const favorito = page.getByRole("button", { name: "Favoritar" });
  await favorito.click();
  await expect(
    page.getByRole("button", { name: "Favoritado" }),
  ).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("button", { name: "Menu do usuário" }).click();
  await page.getByRole("menuitem", { name: "Sair" }).click();
  await expect(page.getByRole("link", { name: "Entrar" })).toBeVisible();
  await expect(
    context.cookies().then((cookies) =>
      cookies.filter(({ name }) => ["token", "refresh_token"].includes(name)),
    ),
  ).resolves.toHaveLength(0);
});
