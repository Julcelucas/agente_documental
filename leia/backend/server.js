import express from 'express'
import cors from 'cors'
import multer from 'multer'
import { randomUUID } from 'node:crypto'
import { supabase } from './supabase.js'

const app = express()
const PORT = 3000
const BUCKET = 'documentos-leia'

app.use(
  cors({
    origin: 'http://localhost:5173',
  }),
)

app.use(express.json())

// Verifica se o utilizador tem uma sessão válida no Supabase.
async function exigirAutenticacao(req, res, next) {
  const cabecalho = req.headers.authorization

  if (!cabecalho || !cabecalho.startsWith('Bearer ')) {
    return res.status(401).json({
      sucesso: false,
      mensagem: 'Autenticação necessária. Inicia sessão para continuar.',
    })
  }

  const token = cabecalho.slice(7).trim()

  if (!token) {
    return res.status(401).json({
      sucesso: false,
      mensagem: 'Token de acesso inválido.',
    })
  }

  try {
    const { data, error } = await supabase.auth.getUser(token)

    if (error || !data.user) {
      return res.status(401).json({
        sucesso: false,
        mensagem: 'Sessão inválida ou expirada. Inicia sessão novamente.',
      })
    }

    req.user = data.user
    next()
  } catch (error) {
    console.error('Erro ao validar sessão:', error.message)

    return res.status(503).json({
      sucesso: false,
      mensagem: 'Não foi possível validar a sessão neste momento.',
    })
  }
}

// Configuração do upload.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (req, file, callback) => {
    const tiposPermitidos = [
      'application/pdf',
      'image/jpeg',
      'image/png',
    ]

    const extensoesPermitidas = /\.(pdf|jpe?g|png)$/i

    if (
      tiposPermitidos.includes(file.mimetype) &&
      extensoesPermitidas.test(file.originalname)
    ) {
      callback(null, true)
    } else {
      callback(
        new Error('Formato não permitido. Envia PDF, JPG ou PNG.'),
      )
    }
  },
})

// Rotas públicas de informação e diagnóstico.
app.get('/', (req, res) => {
  res.json({
    nome: 'LEIA',
    descricao: 'Linguistic Evaluation & Intelligent Analysis',
    estado: 'Servidor ativo',
  })
})

app.get('/api/health', (req, res) => {
  res.json({
    sucesso: true,
    mensagem: 'API da LEIA está a funcionar.',
  })
})

// Consulta de documentos: exige autenticação.
app.get('/api/documentos', exigirAutenticacao, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('documentos')
      .select(
        'id, nome_arquivo, tipo_mime, tamanho_bytes, estado, criado_em',
      )
      .order('criado_em', { ascending: false })

    if (error) {
      console.error('Erro ao listar documentos:', error.message)

      return res.status(500).json({
        sucesso: false,
        mensagem: 'Não foi possível consultar os documentos.',
      })
    }

    return res.json({
      sucesso: true,
      total: data.length,
      documentos: data,
    })
  } catch (error) {
    console.error(
      'Erro inesperado ao listar documentos:',
      error.message,
    )

    return res.status(500).json({
      sucesso: false,
      mensagem: 'Ocorreu um erro ao consultar os documentos.',
    })
  }
})

// Upload: exige autenticação antes de receber o ficheiro.
app.post(
  '/api/documentos/upload',
  exigirAutenticacao,
  (req, res) => {
    upload.single('documento')(req, res, async (erro) => {
      if (erro) {
        return res.status(400).json({
          sucesso: false,
          mensagem: erro.message,
        })
      }

      if (!req.file) {
        return res.status(400).json({
          sucesso: false,
          mensagem: 'Nenhum documento foi enviado.',
        })
      }

      const ficheiro = req.file
      const extensao = ficheiro.originalname
        .split('.')
        .pop()
        .toLowerCase()

      const nomeArmazenado = `${randomUUID()}.${extensao}`
      const caminho = `documentos/${nomeArmazenado}`

      try {
        const { error: erroUpload } = await supabase.storage
          .from(BUCKET)
          .upload(caminho, ficheiro.buffer, {
            contentType: ficheiro.mimetype,
            upsert: false,
          })

        if (erroUpload) {
          console.error('Erro no Storage:', erroUpload.message)

          return res.status(502).json({
            sucesso: false,
            mensagem:
              'Não foi possível guardar o documento no armazenamento.',
          })
        }

        const { data, error: erroBaseDados } = await supabase
          .from('documentos')
          .insert({
            nome_arquivo: ficheiro.originalname,
            tipo_mime: ficheiro.mimetype,
            tamanho_bytes: ficheiro.size,
            caminho_armazenamento: caminho,
            estado: 'pendente',
          })
          .select('id, nome_arquivo, estado, criado_em')
          .single()

        if (erroBaseDados) {
          console.error(
            'Erro na base de dados:',
            erroBaseDados.message,
          )

          const { error: erroRemocao } = await supabase.storage
            .from(BUCKET)
            .remove([caminho])

          if (erroRemocao) {
            console.error(
              'Não foi possível remover o ficheiro após a falha:',
              erroRemocao.message,
            )
          }

          return res.status(502).json({
            sucesso: false,
            mensagem:
              'O ficheiro foi recebido, mas não foi possível registar os seus dados.',
          })
        }

        return res.status(201).json({
          sucesso: true,
          mensagem: 'Documento guardado com sucesso.',
          documento: data,
        })
      } catch (error) {
        console.error('Erro inesperado no upload:', error.message)

        return res.status(500).json({
          sucesso: false,
          mensagem:
            'Ocorreu um erro interno ao guardar o documento.',
        })
      }
    })
  },
)

app.listen(PORT, () => {
  console.log(`Servidor LEIA ativo em http://localhost:${PORT}`)
})
