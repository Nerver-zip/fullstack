import { Test, TestingModule } from '@nestjs/testing';
import { WorkersController } from './workers.controller';
import { Worker, WorkersService } from './workers.service';

describe('WorkersController', () => {
  let controller: WorkersController;

  const mockWorker: Worker = {
    id: 1,
    nome: 'Worker-Node-01',
    capacidadeCores: 8,
    status: 'DISPONIVEL',
    taskIdAtual: null,
  };

  const mockWorkersService = {
    findAll: jest.fn().mockResolvedValue([mockWorker]),
    findOne: jest.fn().mockResolvedValue(mockWorker),
    create: jest.fn().mockResolvedValue(mockWorker),
    update: jest.fn().mockResolvedValue({ ...mockWorker, status: 'OCUPADO' }),
    patch: jest.fn().mockResolvedValue({ ...mockWorker, status: 'OCUPADO' }),
    remove: jest.fn().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [WorkersController],
      providers: [
        {
          provide: WorkersService,
          useValue: mockWorkersService,
        },
      ],
    }).compile();

    controller = module.get<WorkersController>(WorkersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('findAll() deve retornar array de workers', async () => {
    expect(await controller.findAll()).toEqual([mockWorker]);
    expect(mockWorkersService.findAll).toHaveBeenCalled();
  });

  it('findOne() deve retornar um worker', async () => {
    expect(await controller.findOne(1)).toEqual(mockWorker);
    expect(mockWorkersService.findOne).toHaveBeenCalledWith(1);
  });

  it('create() deve criar e retornar um worker', async () => {
    const dto = { nome: 'Worker-Node-01', capacidadeCores: 8 };
    expect(await controller.create(dto)).toEqual(mockWorker);
    expect(mockWorkersService.create).toHaveBeenCalledWith(dto);
  });

  it('update() deve atualizar o worker', async () => {
    const dto = {
      nome: 'Worker-Node-01',
      capacidadeCores: 8,
      status: 'OCUPADO',
      taskIdAtual: 1,
    };
    expect(await controller.update(1, dto)).toEqual({
      ...mockWorker,
      status: 'OCUPADO',
    });
    expect(mockWorkersService.update).toHaveBeenCalledWith(1, dto);
  });

  it('patch() deve atualizar parcialmente o worker', async () => {
    const dto = { status: 'OCUPADO', taskIdAtual: 1 };
    expect(await controller.patch(1, dto)).toEqual({
      ...mockWorker,
      status: 'OCUPADO',
    });
    expect(mockWorkersService.patch).toHaveBeenCalledWith(1, dto);
  });

  it('remove() deve remover o worker', async () => {
    await controller.remove(1);
    expect(mockWorkersService.remove).toHaveBeenCalledWith(1);
  });
});
