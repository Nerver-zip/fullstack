import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

describe('WorkersController (e2e)', () => {
  let app: INestApplication<App>;
  const workersFilePath = join(process.cwd(), 'data', 'workers.json');
  let originalFileContent: string | null = null;

  beforeAll(async () => {
    try {
      originalFileContent = await readFile(workersFilePath, 'utf-8');
    } catch {
      originalFileContent = '[]';
    }

    // Inicializa arquivo limpo para o teste
    await writeFile(workersFilePath, '[]', 'utf-8');

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    if (originalFileContent !== null) {
      await writeFile(workersFilePath, originalFileContent, 'utf-8');
    }
  });

  let createdWorkerId: number;

  it('GET /workers - deve retornar lista vazia inicialmente', async () => {
    const response = await request(app.getHttpServer())
      .get('/workers')
      .expect(200);

    expect(response.body).toEqual([]);
  });

  it('POST /workers - deve criar um novo worker', async () => {
    const newWorker = {
      nome: 'Worker-Node-01',
      capacidadeCores: 8,
    };

    const response = await request(app.getHttpServer())
      .post('/workers')
      .send(newWorker)
      .expect(201);

    expect(response.body).toMatchObject({
      id: expect.any(Number),
      nome: newWorker.nome,
      capacidadeCores: newWorker.capacidadeCores,
      status: 'DISPONIVEL',
      taskIdAtual: null,
    });

    createdWorkerId = response.body.id;
  });

  it('GET /workers - deve listar os workers criados', async () => {
    const response = await request(app.getHttpServer())
      .get('/workers')
      .expect(200);

    expect(response.body).toBeInstanceOf(Array);
    expect(response.body).toHaveLength(1);
    expect(response.body[0].id).toBe(createdWorkerId);
  });

  it('GET /workers/:id - deve retornar o worker criado', async () => {
    const response = await request(app.getHttpServer())
      .get(`/workers/${createdWorkerId}`)
      .expect(200);

    expect(response.body.id).toBe(createdWorkerId);
    expect(response.body.nome).toBe('Worker-Node-01');
  });

  it('GET /workers/:id - deve retornar 404 para ID inexistente', async () => {
    await request(app.getHttpServer()).get('/workers/999999').expect(404);
  });

  it('PUT /workers/:id - deve atualizar o worker completamente', async () => {
    const updatedData = {
      nome: 'Worker-Node-01 (Atualizado)',
      capacidadeCores: 16,
      status: 'OCUPADO',
      taskIdAtual: 1,
    };

    const response = await request(app.getHttpServer())
      .put(`/workers/${createdWorkerId}`)
      .send(updatedData)
      .expect(200);

    expect(response.body).toMatchObject(updatedData);
  });

  it('PATCH /workers/:id - deve atualizar campos parcialmente', async () => {
    const patchData = {
      status: 'DISPONIVEL',
      taskIdAtual: null,
    };

    const response = await request(app.getHttpServer())
      .patch(`/workers/${createdWorkerId}`)
      .send(patchData)
      .expect(200);

    expect(response.body.id).toBe(createdWorkerId);
    expect(response.body.status).toBe('DISPONIVEL');
    expect(response.body.taskIdAtual).toBeNull();
    expect(response.body.nome).toBe('Worker-Node-01 (Atualizado)');
    expect(response.body.capacidadeCores).toBe(16);
  });

  it('Persistência - deve manter os dados após reiniciar a aplicação', async () => {
    // Simula reinício da aplicação NestJS
    await app.close();

    const newModuleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = newModuleFixture.createNestApplication();
    await app.init();

    // Verifica se os dados persistiram no arquivo JSON
    const response = await request(app.getHttpServer())
      .get(`/workers/${createdWorkerId}`)
      .expect(200);

    expect(response.body).toMatchObject({
      id: createdWorkerId,
      nome: 'Worker-Node-01 (Atualizado)',
      capacidadeCores: 16,
      status: 'DISPONIVEL',
      taskIdAtual: null,
    });
  });

  it('DELETE /workers/:id - deve remover o worker', async () => {
    await request(app.getHttpServer())
      .delete(`/workers/${createdWorkerId}`)
      .expect(200);

    // Confirma que não existe mais
    await request(app.getHttpServer())
      .get(`/workers/${createdWorkerId}`)
      .expect(404);
  });

  it('DELETE /workers/:id - deve retornar 404 ao tentar remover worker inexistente', async () => {
    await request(app.getHttpServer()).delete('/workers/999999').expect(404);
  });
});
