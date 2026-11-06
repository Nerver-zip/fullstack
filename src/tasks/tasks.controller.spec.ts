import { Test, TestingModule } from '@nestjs/testing';
import { TasksController } from './tasks.controller';
import { TasksService, Task } from './tasks.service';

describe('TasksController', () => {
  let controller: TasksController;

  const mockTask: Task = {
    id: 1,
    descricao: 'Test task',
    inicio: 1,
    fim: 100,
    status: 'PENDENTE',
    resultado: null,
  };

  const mockTasksService = {
    findAll: jest.fn().mockResolvedValue([mockTask]),
    findOne: jest.fn().mockResolvedValue(mockTask),
    create: jest.fn().mockResolvedValue(mockTask),
    update: jest.fn().mockResolvedValue({ ...mockTask, status: 'CONCLUIDA' }),
    patch: jest.fn().mockResolvedValue({ ...mockTask, status: 'CONCLUIDA' }),
    remove: jest.fn().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TasksController],
      providers: [
        {
          provide: TasksService,
          useValue: mockTasksService,
        },
      ],
    }).compile();

    controller = module.get<TasksController>(TasksController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('findAll() deve retornar array de tarefas', async () => {
    expect(await controller.findAll()).toEqual([mockTask]);
    expect(mockTasksService.findAll).toHaveBeenCalled();
  });

  it('findOne() deve retornar uma tarefa', async () => {
    expect(await controller.findOne(1)).toEqual(mockTask);
    expect(mockTasksService.findOne).toHaveBeenCalledWith(1);
  });

  it('create() deve criar e retornar uma tarefa', async () => {
    const dto = { descricao: 'Test task', inicio: 1, fim: 100 };
    expect(await controller.create(dto)).toEqual(mockTask);
    expect(mockTasksService.create).toHaveBeenCalledWith(dto);
  });

  it('update() deve atualizar a tarefa', async () => {
    const dto = {
      descricao: 'Test task',
      inicio: 1,
      fim: 100,
      status: 'CONCLUIDA',
      resultado: null,
    };
    expect(await controller.update(1, dto)).toEqual({
      ...mockTask,
      status: 'CONCLUIDA',
    });
    expect(mockTasksService.update).toHaveBeenCalledWith(1, dto);
  });

  it('patch() deve atualizar parcialmente a tarefa', async () => {
    const dto = { status: 'CONCLUIDA' };
    expect(await controller.patch(1, dto)).toEqual({
      ...mockTask,
      status: 'CONCLUIDA',
    });
    expect(mockTasksService.patch).toHaveBeenCalledWith(1, dto);
  });

  it('remove() deve remover a tarefa', async () => {
    await controller.remove(1);
    expect(mockTasksService.remove).toHaveBeenCalledWith(1);
  });
});
