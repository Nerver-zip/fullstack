import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

describe('TasksController (e2e)', () => {
  let app: INestApplication<App>;
  const tasksFilePath = join(process.cwd(), 'data', 'tasks.json');
  let originalFileContent: string | null = null;

  beforeAll(async () => {
    try {
      originalFileContent = await readFile(tasksFilePath, 'utf-8');
    } catch {
      originalFileContent = '[]';
    }

    // Inicializa arquivo limpo para o teste
    await writeFile(tasksFilePath, '[]', 'utf-8');

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    if (originalFileContent !== null) {
      await writeFile(tasksFilePath, originalFileContent, 'utf-8');
    }
  });

  let createdTaskId: number;

  it('GET /tasks - deve retornar lista vazia inicialmente', async () => {
    const response = await request(app.getHttpServer())
      .get('/tasks')
      .expect(200);

    expect(response.body).toEqual([]);
  });

  it('POST /tasks - deve criar uma nova tarefa', async () => {
    const newTask = {
      descricao: 'Calcular primos no intervalo 1-1000',
      inicio: 1,
      fim: 1000,
    };

    const response = await request(app.getHttpServer())
      .post('/tasks')
      .send(newTask)
      .expect(201);

    expect(response.body).toMatchObject({
      id: expect.any(Number),
      descricao: newTask.descricao,
      inicio: newTask.inicio,
      fim: newTask.fim,
      status: 'PENDENTE',
      resultado: null,
    });

    createdTaskId = response.body.id;
  });

  it('GET /tasks - deve listar as tarefas criadas', async () => {
    const response = await request(app.getHttpServer())
      .get('/tasks')
      .expect(200);

    expect(response.body).toBeInstanceOf(Array);
    expect(response.body).toHaveLength(1);
    expect(response.body[0].id).toBe(createdTaskId);
  });

  it('GET /tasks/:id - deve retornar a tarefa criada', async () => {
    const response = await request(app.getHttpServer())
      .get(`/tasks/${createdTaskId}`)
      .expect(200);

    expect(response.body.id).toBe(createdTaskId);
    expect(response.body.descricao).toBe('Calcular primos no intervalo 1-1000');
  });

  it('GET /tasks/:id - deve retornar 404 para ID inexistente', async () => {
    await request(app.getHttpServer()).get('/tasks/999999').expect(404);
  });

  it('PUT /tasks/:id - deve atualizar a tarefa completamente', async () => {
    const updatedData = {
      descricao: 'Calcular primos 1-1000 (atualizado)',
      inicio: 1,
      fim: 1000,
      status: 'EM_ANDAMENTO',
      resultado: null,
    };

    const response = await request(app.getHttpServer())
      .put(`/tasks/${createdTaskId}`)
      .send(updatedData)
      .expect(200);

    expect(response.body).toMatchObject(updatedData);
  });

  it('PATCH /tasks/:id - deve atualizar campos parcialmente', async () => {
    const patchData = {
      status: 'CONCLUIDA',
      resultado: [2, 3, 5, 7, 11],
    };

    const response = await request(app.getHttpServer())
      .patch(`/tasks/${createdTaskId}`)
      .send(patchData)
      .expect(200);

    expect(response.body.id).toBe(createdTaskId);
    expect(response.body.status).toBe('CONCLUIDA');
    expect(response.body.resultado).toEqual([2, 3, 5, 7, 11]);
    expect(response.body.descricao).toBe('Calcular primos 1-1000 (atualizado)');
  });

  it('Persistência - deve manter os dados após reiniciar a aplicação', async () => {
    // Simula reinício da aplicação NestJS
    await app.close();

    const newModuleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = newModuleFixture.createNestApplication();
    await app.init();

    // Verifica se os dados salvos anteriormente continuam lá
    const response = await request(app.getHttpServer())
      .get(`/tasks/${createdTaskId}`)
      .expect(200);

    expect(response.body).toMatchObject({
      id: createdTaskId,
      status: 'CONCLUIDA',
      resultado: [2, 3, 5, 7, 11],
    });
  });

  it('DELETE /tasks/:id - deve remover a tarefa', async () => {
    await request(app.getHttpServer())
      .delete(`/tasks/${createdTaskId}`)
      .expect(200);

    // Confirma que a tarefa não existe mais
    await request(app.getHttpServer())
      .get(`/tasks/${createdTaskId}`)
      .expect(404);
  });

  it('DELETE /tasks/:id - deve retornar 404 ao tentar remover tarefa inexistente', async () => {
    await request(app.getHttpServer()).delete('/tasks/999999').expect(404);
  });
});
