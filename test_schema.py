from app.schemas import TransactionCreate

transaction = TransactionCreate(
    transaction_id="TXN-TEST-001",
    user_id="USER-TEST-001",
    amount=2500.50,
    merchant="Demo Store",
    location="Ravulapalem"
)

print("SCHEMA VALIDATION SUCCESSFUL")
print(transaction.model_dump())