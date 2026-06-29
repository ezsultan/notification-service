import { Injectable } from '@nestjs/common';
import * as Handlebars from 'handlebars';
import * as fs from 'fs';
import * as path from 'path';
import { LoggerService } from '../../core/logger/logger.service';

@Injectable()
export class TemplateService {
  private readonly templateDir: string;
  private readonly cache: Map<string, HandlebarsTemplateDelegate> = new Map();

  constructor(private readonly logger: LoggerService) {
    this.templateDir = path.resolve(process.cwd(), 'templates');
    this.ensureTemplateDirectory();
  }

  private ensureTemplateDirectory(): void {
    if (!fs.existsSync(this.templateDir)) {
      fs.mkdirSync(this.templateDir, { recursive: true });
      this.logger.log(
        `Template directory created at ${this.templateDir}`,
        'TemplateService',
      );
    }
  }

  async render(templateName: string, context: Record<string, any>): Promise<string> {
    const startTime = Date.now();

    try {
      let template = this.cache.get(templateName);

      if (!template) {
        const templatePath = path.join(this.templateDir, `${templateName}.hbs`);
        if (!fs.existsSync(templatePath)) {
          throw new Error(`Template "${templateName}" not found at ${templatePath}`);
        }

        const source = fs.readFileSync(templatePath, 'utf-8');
        template = Handlebars.compile(source);
        this.cache.set(templateName, template);
      }

      const html = template(context);
      const processingTime = Date.now() - startTime;

      this.logger.log(
        `Template "${templateName}" rendered in ${processingTime}ms`,
        'TemplateService',
      );

      return html;
    } catch (error) {
      this.logger.error(
        `Failed to render template "${templateName}"`,
        (error as Error).message,
        'TemplateService',
      );
      throw error;
    }
  }

  clearCache(): void {
    this.cache.clear();
    this.logger.log('Template cache cleared', 'TemplateService');
  }
}
