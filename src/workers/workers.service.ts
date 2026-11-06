import { Injectable, NotFoundException } from '@nestjs/common';
import { writeFile, readFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { CreateWorkerDto } from './dto/create-worker.dto';
import { UpdateWorkerDto } from './dto/update-worker.dto';

export interface Worker {
  id: number;
  nome: string;
  capacidadeCores: number;
  status: string;
  taskIdAtual: number | null;
}

@Injectable()
export class WorkersService {
  private readonly filePath = join(process.cwd(), 'data', 'workers.json');

  private writeQueue: Promise<void> = Promise.resolve();

  private async readWorkers(): Promise<Worker[]> {
    try {
      const content = await readFile(this.filePath, 'utf-8');
      if (!content.trim()) {
        return [];
      }
      return JSON.parse(content) as Worker[];
    } catch (error: any) {
      if (error && (error as NodeJS.ErrnoException).code === 'ENOENT') {
        return [];
      }
      throw error;
    }
  }

  private async saveWorkers(workers: Worker[]): Promise<void> {
    const content = JSON.stringify(workers, null, 2);

    this.writeQueue = this.writeQueue
      .catch(() => {})
      .then(async () => {
        await mkdir(dirname(this.filePath), { recursive: true });
        await writeFile(this.filePath, content, 'utf-8');
      });

    await this.writeQueue;
  }

  async findAll(): Promise<Worker[]> {
    return this.readWorkers();
  }

  async findOne(id: number): Promise<Worker> {
    const workers = await this.readWorkers();
    const worker = workers.find((item) => item.id === id);

    if (!worker) {
      throw new NotFoundException('Worker não encontrado');
    }

    return worker;
  }

  async create(dto: CreateWorkerDto): Promise<Worker> {
    const workers = await this.readWorkers();

    const worker: Worker = {
      id:
        workers.length > 0
          ? Math.max(...workers.map((item) => item.id)) + 1
          : 1,
      nome: dto.nome,
      capacidadeCores: dto.capacidadeCores,
      status: 'DISPONIVEL',
      taskIdAtual: null,
    };

    workers.push(worker);
    await this.saveWorkers(workers);

    return worker;
  }

  async update(id: number, dto: UpdateWorkerDto): Promise<Worker> {
    const workers = await this.readWorkers();
    const index = workers.findIndex((item) => item.id === id);

    if (index === -1) {
      throw new NotFoundException('Worker não encontrado');
    }

    workers[index] = {
      id,
      nome: dto.nome ?? workers[index].nome,
      capacidadeCores: dto.capacidadeCores ?? workers[index].capacidadeCores,
      status: dto.status ?? workers[index].status,
      taskIdAtual:
        dto.taskIdAtual !== undefined
          ? dto.taskIdAtual
          : workers[index].taskIdAtual,
    };

    await this.saveWorkers(workers);

    return workers[index];
  }

  async patch(id: number, dto: Partial<UpdateWorkerDto>): Promise<Worker> {
    const workers = await this.readWorkers();
    const index = workers.findIndex((item) => item.id === id);

    if (index === -1) {
      throw new NotFoundException('Worker não encontrado');
    }

    workers[index] = {
      ...workers[index],
      ...dto,
      id,
    };

    await this.saveWorkers(workers);

    return workers[index];
  }

  async remove(id: number): Promise<void> {
    const workers = await this.readWorkers();
    const filteredWorkers = workers.filter((item) => item.id !== id);

    if (filteredWorkers.length === workers.length) {
      throw new NotFoundException('Worker não encontrado');
    }

    await this.saveWorkers(filteredWorkers);
  }
}
