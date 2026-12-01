DEFAULT_CATEGORIES = {
  "expense" => [
    "Alimentação", "Mercado", "Moradia", "Contas de casa", "Transporte", "Saúde", "Educação", "Lazer",
    "Compras", "Vestuário", "Assinaturas", "Viagens", "Pets", "Presentes", "Impostos e taxas",
    "Dívidas e empréstimos", "Outras despesas"
  ],
  "income" => [
    "Salário", "13º e bônus", "Freelance", "Vendas", "Investimentos", "Reembolsos",
    "Presentes recebidos", "Outras receitas"
  ]
}.freeze

DEFAULT_CATEGORIES.each do |kind, names|
  names.each do |name|
    Category.find_or_create_by!(user_id: nil, kind: kind, name: name)
  end
end
