# Sugestão: Adicionar Campo Avatar ao Backend

## Problema Atual

O frontend estava tentando acessar `user.user_metadata.avatar_url`, mas o backend não retorna esse campo. O backend atual retorna:

```json
{
  "id": 1,
  "name": "João Silva",
  "email": "joao@example.com",
  "is_active": true,
  "preferences": {}
}
```

## Solução Temporária no Frontend

Corrigi o frontend para:
- Usar `user.name` ao invés de `user.user_metadata.full_name`
- Usar `user.email` diretamente
- Não usar `avatar_url` (mostra apenas fallback com inicial do nome)

## Sugestão para Backend

### Opção 1: Adicionar campo `avatar_url` ao UserResponse

**Modificar o modelo User:**
```python
# Adicionar campo avatar_url à tabela users
avatar_url = Column(String, nullable=True)
```

**Atualizar UserResponse:**
```python
class UserResponse(BaseModel):
    id: int
    name: str
    email: str
    is_active: bool
    preferences: Optional[Dict[str, Any]] = None
    avatar_url: Optional[str] = None  # NOVO
```

### Opção 2: Criar endpoint para upload de avatar

**Novo endpoint:**
```
PUT /api/user/avatar
```

**Request:**
```json
{
  "avatar_url": "https://example.com/avatar.jpg"
}
```

Ou usar upload de arquivo:
```
POST /api/user/avatar/upload
Content-Type: multipart/form-data
```

**Response:**
```json
{
  "avatar_url": "https://your-storage.com/avatars/user-123.jpg"
}
```

### Opção 3: Usar serviço de avatar automático

Usar um serviço como:
- **Gravatar**: `https://www.gravatar.com/avatar/{md5(email)}`
- **UI Avatars**: `https://ui-avatars.com/api/?name={name}&background=random`
- **DiceBear**: `https://api.dicebear.com/7.x/initials/svg?seed={name}`

**Implementação no backend:**
```python
def get_avatar_url(user: User) -> str:
    if user.avatar_url:
        return user.avatar_url
    # Fallback para serviço externo
    import hashlib
    email_hash = hashlib.md5(user.email.lower().encode()).hexdigest()
    return f"https://www.gravatar.com/avatar/{email_hash}?d=identicon"
```

## Recomendação

**Recomendo a Opção 1 + Opção 3 combinadas:**
1. Adicionar campo `avatar_url` opcional ao modelo User
2. Se `avatar_url` for None, gerar automaticamente usando Gravatar ou UI Avatars
3. Criar endpoint para atualizar avatar quando necessário

Isso permite:
- Usuários podem fazer upload de avatar próprio
- Fallback automático para quem não tem avatar
- Sem necessidade de mudanças grandes no frontend

## Endpoints Necessários

1. **GET /api/user/profile** - Já existe, só precisa retornar `avatar_url`
2. **PUT /api/user/avatar** - Novo endpoint para atualizar avatar
3. **POST /api/user/avatar/upload** - Opcional, para upload direto de arquivo

## Exemplo de Implementação

```python
@router.put("/user/avatar")
async def update_avatar(
    avatar_data: dict = Body(...),
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    """Update user avatar URL."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    user.avatar_url = avatar_data.get("avatar_url")
    db.commit()
    db.refresh(user)
    
    return {"avatar_url": user.avatar_url}
```

