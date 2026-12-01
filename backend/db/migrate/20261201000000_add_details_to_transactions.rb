class AddDetailsToTransactions < ActiveRecord::Migration[8.1]
  def change
    add_column :transactions, :payment_method, :integer
    add_column :transactions, :notes, :text
  end
end
