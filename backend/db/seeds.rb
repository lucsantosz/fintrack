DEFAULT_CATEGORIES = {
  "expense" => [
    "Alimentação", "Mercado", "Moradia", "Contas de casa", "Transporte", "Saúde", "Educação", "Lazer",
    "Compras", "Assinaturas", "Impostos e taxas",
    "Dívidas e empréstimos", "Outras despesas"
  ],
  "income" => [
    "Salário", "Freelance", "Vendas", "Investimentos", "Reembolsos",
    "Outras receitas"
  ]
}.freeze

DEFAULT_CATEGORIES.each do |kind, names|
  names.each do |name|
    Category.find_or_create_by!(user_id: nil, kind: kind, name: name)
  end
end
