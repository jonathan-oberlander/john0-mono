import Fastify from 'fastify'
import { GraphQLUpload } from 'graphql-upload-minimal'
import mercurius from 'mercurius'
import mercuriusUpload from 'mercurius-upload'
import type { Readable } from 'stream'

interface GraphQLUploadFile {
  filename: string
  mimetype: string
  encoding: string
  createReadStream: () => Readable
}

const fastify = Fastify({ 
  logger: {
    transport: {
      target: 'pino-pretty',
    },
    level: 'debug',
  },
})

const schema = `
  scalar Upload
  
  type Query {
    hello: String!
  }
  
  type Mutation {
    uploadFile(file: Upload!): Boolean!
  }
`

const resolvers = {
  Upload: GraphQLUpload,
  Query: {
    hello: () => 'Hello',
  },
  Mutation: {
    uploadFile: async (
      _: unknown,
      { file }: { file: Promise<GraphQLUploadFile> },
    ): Promise<boolean> => {
      const { filename, createReadStream } = await file
      console.log('\n', `Successfully received stream for: ${filename}`, '\n')

      // Drain the file data
      const stream = createReadStream()
      for await (const chunk of stream) {
        console.log(chunk)
      }

      return true
    },
  },
}

const start = async () => {
  try {
    await fastify.register(mercuriusUpload)
    await fastify.register(mercurius, {
      schema,
      resolvers,
    })
    await fastify.listen({ port: 4000, host: '0.0.0.0' })
  } catch (err) {
    fastify.log.error(err)
    process.exit(1)
  }
}

start()
