# Hidralpress Backend - Sistema de Automação Fotográfica

## Visão Geral

O Hidralpress Backend é um sistema Django REST API desenvolvido para automatizar o registro fotográfico da empresa Hidralpress. O sistema organiza automaticamente as fotos e vídeos capturados pela equipe, salvando-os em pastas específicas baseadas na Ordem de Serviço (OS) e setor (montagem ou desmontagem).

### Arquitetura do Sistema

O sistema utiliza uma arquitetura baseada em Django REST Framework com os seguintes componentes principais:

- **Backend**: Django 4.2 com Django REST Framework
- **Banco de Dados**: PostgreSQL
- **Armazenamento**: Sistema de arquivos customizado com Django Storage
- **Processamento de Imagens**: Django ImageKit para thumbnails
- **API**: RESTful API com ViewSets e endpoints customizados

### Fluxo de Trabalho

1. **Criação de OS**: Ordens de Serviço são criadas e associadas a setores
2. **Definição de Etapas**: Cada setor possui etapas específicas (Chegada, Desmontado, Pronto, Montagem, Teste)
3. **Captura de Mídia**: Fotos e vídeos são associados a etapas específicas de uma OS
4. **Organização Automática**: Arquivos são salvos em estrutura de pastas organizada
5. **Recuperação**: API permite consulta e recuperação de conteúdo por OS e etapa

## Tecnologias Utilizadas

- **Django 4.2**: Framework web principal
- **Django REST Framework 3.14.0**: API REST
- **PostgreSQL**: Banco de dados principal
- **Django ImageKit 5.0.0**: Processamento e otimização de imagens
- **Pillow 10.4.0**: Manipulação de imagens
- **psycopg2-binary 2.9.10**: Driver PostgreSQL
- **Gunicorn 23.0.0**: Servidor WSGI para produção

## Modelos de Dados

### Sector
Representa os setores da empresa (Montagem e Desmontagem).

```python
class Sector(models.Model):
    name = models.CharField(max_length=11, choices=Sectors.choices)
```

**Opções disponíveis:**
- `desmontagem` - Desmontagem
- `montagem` - Montagem

### Step
Representa as etapas dentro de cada setor.

```python
class Step(models.Model):
    name = models.CharField(max_length=15, choices=Steps.choices)
    sector = models.ForeignKey(Sector, related_name="step", on_delete=models.CASCADE)
```

**Opções disponíveis:**
- `C-EQUIPAMENTO` - Chegada
- `E-DESMONTADO` - Desmontado
- `E-PRONTO` - Pronto
- `E-MONTAGEM` - Montagem
- `E-TESTE` - Teste

### OS (Ordem de Serviço)
Representa as ordens de serviço da empresa.

```python
class OS(models.Model):
    os = models.CharField(max_length=100, unique=True, db_index=True)
    path = models.CharField(max_length=1024, unique=True, db_index=True, null=True, blank=True)
    sector = models.ForeignKey(Sector, related_name="os", null=True, blank=True, on_delete=models.CASCADE)
```

### StepOs
Tabela de relacionamento entre Step e OS.

```python
class StepOs(models.Model):
    step = models.ForeignKey(Step, related_name='step_os', on_delete=models.CASCADE)
    os = models.ForeignKey(OS, related_name='step_os', on_delete=models.CASCADE)
```

### Image
Armazena informações das imagens capturadas.

```python
class Image(models.Model):
    step_os = models.ForeignKey(StepOs, related_name='images', on_delete=models.CASCADE)
    image = models.ImageField(upload_to=upload_to_server, max_length=1000)
    thumbnail = ImageSpecField(...)  # Thumbnail automático 360x640
    created_at = models.DateTimeField(default=now)
```

### Video
Armazena informações dos vídeos capturados.

```python
class Video(models.Model):
    step_os = models.ForeignKey(StepOs, related_name='videos', on_delete=models.CASCADE)
    video = models.FileField(upload_to=upload_to_server, max_length=1000)
    created_at = models.DateTimeField(default=now)
```

## Instalação e Configuração

### Pré-requisitos

- Python 3.8+
- PostgreSQL 12+
- Git

### 1. Clone o Repositório

```bash
git clone https://github.com/seu-usuario/hidralpress-backend.git
cd hidralpress-backend
```

### 2. Configuração do Ambiente Virtual

```bash
python -m venv venv
source venv/bin/activate  # Linux/Mac
# ou
venv\Scripts\activate  # Windows
```

### 3. Instalação das Dependências

```bash
pip install -r requirements.txt
```

### 4. Configuração do Banco de Dados

Crie um banco PostgreSQL e configure as credenciais no `settings.py`:

```python
DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql_psycopg2",
        "NAME": "saf2",
        "USER": "admin",
        "PASSWORD": "SAF@hidral",
        "HOST": "localhost",
        "PORT": "5432",
    }
}
```

### 5. Executar Migrações

```bash
python manage.py migrate
```

### 6. Criar Superusuário (Opcional)

```bash
python manage.py createsuperuser
```

### 7. Executar o Servidor

```bash
python manage.py runserver
```

O servidor estará disponível em `http://localhost:8000`

## Configuração de Armazenamento

O sistema utiliza um sistema de armazenamento customizado configurado em `storages.py`:

```python
STORAGES = {
    "default": {
        "BACKEND": "hidralpress_backend.storages.MyFileSystemStorage",
        "OPTIONS": {
            "location": "/mnt/c-prod"  # Caminho de armazenamento
        }
    }
}
```

### Estrutura de Pastas

Os arquivos são organizados automaticamente na seguinte estrutura:

```
/mnt/c-prod/
├── OS-12345-23/
│   ├── C-EQUIPAMENTO/
│   │   ├── imagem_2024-01-15_10-30-00.jpg
│   │   └── video_2024-01-15_10-35-00.mp4
│   ├── E-DESMONTADO/
│   └── E-MONTAGEM/
```

## Documentação da API

### Base URL
```
http://localhost:8000
```

### Autenticação
Atualmente o sistema não implementa autenticação. Para produção, recomenda-se implementar autenticação JWT ou similar.

---

## Endpoints da API

### 1. Gestão de OS (Ordens de Serviço)

#### `GET /os/`
Lista todas as ordens de serviço.

**Resposta:**
```json
[
    {
        "id": 1,
        "os": "OS-12345-23",
        "sector": "montagem"
    }
]
```

#### `POST /os/`
Cria uma nova OS e opcionalmente adiciona imagem/vídeo.

**Corpo da Requisição:**
```json
{
    "os": "OS-12345-23",
    "sector": "montagem",
    "step": "C-EQUIPAMENTO",
    "image": "<arquivo_imagem>",
    "video": "<arquivo_video>"
}
```

**Resposta:**
```json
{
    "os": "OS-12345-23",
    "sector": "montagem",
    "step": "C-EQUIPAMENTO",
    "image_response": {
        "id": 1,
        "step_os": 1,
        "image": "http://192.168.0.6:8000/media/OS-12345-23/C-EQUIPAMENTO/imagem_2024-01-15_10-30-00.jpg",
        "thumbnail": "http://192.168.0.6:8000/media/CACHE/images/thumb_360x640.jpg",
        "created_at": "2024-01-15T10:30:00Z"
    },
    "video_response": null
}
```

#### `GET /os/{id}/`
Retorna uma OS específica.

#### `PUT /os/{id}/`
Atualiza uma OS existente.

#### `DELETE /os/{id}/`
Remove uma OS.

---

### 2. Gestão de Setores

#### `GET /sectors/`
Lista todos os setores.

**Resposta:**
```json
[
    {
        "id": 1,
        "name": "montagem"
    },
    {
        "id": 2,
        "name": "desmontagem"
    }
]
```

#### `POST /sectors/`
Cria um novo setor.

**Corpo da Requisição:**
```json
{
    "name": "montagem"
}
```

---

### 3. Gestão de Etapas

#### `GET /steps/`
Lista todas as etapas com seus setores.

**Resposta:**
```json
[
    {
        "id": 1,
        "name": "C-EQUIPAMENTO",
        "sector": {
            "id": 1,
            "name": "montagem"
        }
    }
]
```

#### `POST /steps/`
Cria uma nova etapa.

**Corpo da Requisição:**
```json
{
    "name": "C-EQUIPAMENTO",
    "sector": 1
}
```

---

### 4. Gestão de Relacionamentos Step-OS

#### `GET /steps-os/`
Lista todos os relacionamentos entre etapas e OS.

**Resposta:**
```json
[
    {
        "id": 1,
        "step": 1,
        "os": 1
    }
]
```

#### `POST /steps-os/`
Cria um novo relacionamento.

**Corpo da Requisição:**
```json
{
    "step": 1,
    "os": 1
}
```

---

### 5. Gestão de Imagens

#### `GET /images/`
Lista imagens com filtros opcionais.

**Parâmetros de Query:**
- `step`: Nome da etapa (ex: "C-EQUIPAMENTO")
- `os`: Identificador da OS (ex: "OS-12345-23")

**Exemplo:**
```
GET /images/?step=C-EQUIPAMENTO&os=OS-12345-23
```

**Resposta:**
```json
[
    {
        "id": 1,
        "step_os": 1,
        "image": "http://192.168.0.6:8000/media/OS-12345-23/C-EQUIPAMENTO/imagem_2024-01-15_10-30-00.jpg",
        "thumbnail": "http://192.168.0.6:8000/media/CACHE/images/thumb_360x640.jpg",
        "created_at": "2024-01-15T10:30:00Z"
    }
]
```

#### `POST /images/`
Upload de nova imagem.

**Corpo da Requisição:**
```json
{
    "step_os": 1,
    "image": "<arquivo_imagem>"
}
```

#### `DELETE /images/{id}/`
Remove uma imagem e o arquivo do sistema.

**Resposta:**
```json
{
    "detail": "Imagem deletada com sucesso."
}
```

---

### 6. Gestão de Vídeos

#### `GET /videos/`
Lista vídeos com filtros opcionais.

**Parâmetros de Query:**
- `step`: Nome da etapa
- `os`: Identificador da OS

**Exemplo:**
```
GET /videos/?step=C-EQUIPAMENTO&os=OS-12345-23
```

**Resposta:**
```json
[
    {
        "id": 1,
        "step_os": 1,
        "video": "http://192.168.0.6:8000/media/OS-12345-23/C-EQUIPAMENTO/video_2024-01-15_10-35-00.mp4",
        "created_at": "2024-01-15T10:35:00Z"
    }
]
```

#### `POST /videos/`
Upload de novo vídeo.

**Corpo da Requisição:**
```json
{
    "step_os": 1,
    "video": "<arquivo_video>"
}
```

#### `DELETE /videos/{id}/`
Remove um vídeo e o arquivo do sistema.

**Resposta:**
```json
{
    "detail": "Vídeo deletado com sucesso."
}
```

---

### 7. Validação de OS

#### `POST /validate-os/`
Valida se uma OS pode ser utilizada para captura de fotos.

**Corpo da Requisição:**
```json
{
    "os": "OS-12345-23"
}
```

**Resposta (OS válida):**
```json
{
    "ok": true
}
```

**Resposta (OS inválida/ano antigo):**
```json
{
    "ok": false,
    "msg": "Ano indisponível para tirar foto"
}
```

**Resposta (OS não existe):**
```json
{
    "ok": false
}
```

---

### 8. Atualização em Lote de OS

#### `POST /update-all-os/`
Atualiza múltiplas OS a partir de dados em texto.

**Corpo da Requisição:**
```
OS 12345-23 /caminho/para/pasta/OS-12345-23
OS 12346-23 /caminho/para/pasta/OS-12346-23
OS 12347-23 /caminho/para/pasta/OS-12347-23
```

**Resposta:**
```json
{
    "status": "success",
    "message": "Data uploaded successfully"
}
```

---

### 9. Recuperação de Conteúdo Combinado

#### `GET /get-content/`
Retorna imagens e vídeos combinados de uma etapa específica de uma OS.

**Parâmetros de Query:**
- `step`: Nome da etapa
- `os`: Identificador da OS

**Exemplo:**
```
GET /get-content/?step=C-EQUIPAMENTO&os=OS-12345-23
```

**Resposta:**
```json
[
    {
        "image": {
            "id": 1,
            "step_os": 1,
            "image": "http://192.168.0.6:8000/media/OS-12345-23/C-EQUIPAMENTO/imagem_2024-01-15_10-30-00.jpg",
            "thumbnail": "http://192.168.0.6:8000/media/CACHE/images/thumb_360x640.jpg",
            "created_at": "2024-01-15T10:30:00Z"
        }
    },
    {
        "video": {
            "id": 1,
            "step_os": 1,
            "video": "http://192.168.0.6:8000/media/OS-12345-23/C-EQUIPAMENTO/video_2024-01-15_10-35-00.mp4",
            "created_at": "2024-01-15T10:35:00Z"
        }
    }
]
```

---

## Códigos de Status HTTP

- `200 OK`: Requisição bem-sucedida
- `201 Created`: Recurso criado com sucesso
- `400 Bad Request`: Dados inválidos na requisição
- `404 Not Found`: Recurso não encontrado
- `500 Internal Server Error`: Erro interno do servidor

## Tratamento de Erros

### Erro de Validação
```json
{
    "field_name": ["Este campo é obrigatório."]
}
```

### Erro de Arquivo
```json
{
    "detail": "Arquivo não encontrado no sistema."
}
```

### Erro de OS
```json
{
    "ok": false,
    "msg": "Ano indisponível para tirar foto"
}
```

## Configuração de Produção

### Variáveis de Ambiente

Configure as seguintes variáveis para produção:

```bash
# Database
DB_NAME=saf2
DB_USER=admin
DB_PASSWORD=SAF@hidral
DB_HOST=localhost
DB_PORT=5432

# Storage
STORAGE_LOCATION=/mnt/c-prod
BACK_URL=https://seu-dominio.com

# Security
SECRET_KEY=sua-chave-secreta-aqui
DEBUG=False
ALLOWED_HOSTS=seu-dominio.com,www.seu-dominio.com
```

### Deploy com Gunicorn

```bash
gunicorn hidralpress_backend.wsgi:application --bind 0.0.0.0:8000
```

### Nginx Configuration

```nginx
server {
    listen 80;
    server_name seu-dominio.com;
    
    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
    
    location /media/ {
        alias /mnt/c-prod/;
    }
}
```

## Desenvolvimento

### Executar Testes

```bash
python manage.py test
```

### Criar Migrações

```bash
python manage.py makemigrations
python manage.py migrate
```

### Shell Interativo

```bash
python manage.py shell
```

### Comandos Customizados

O projeto inclui comandos de gerenciamento customizados:

```bash
python manage.py update_os
```

## Contribuição

1. Faça um fork do projeto
2. Crie uma branch para sua feature (`git checkout -b feature/nova-feature`)
3. Commit suas mudanças (`git commit -am 'Adiciona nova feature'`)
4. Push para a branch (`git push origin feature/nova-feature`)
5. Abra um Pull Request

