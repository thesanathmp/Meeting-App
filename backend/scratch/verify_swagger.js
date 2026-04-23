import { swaggerSpec } from '../src/core/config/swagger.js';
import fs from 'fs';

try {
  console.log('Generating Swagger Spec...');
  const spec = JSON.stringify(swaggerSpec, null, 2);
  fs.writeFileSync('./swagger_output.json', spec);
  console.log('Swagger Spec generated successfully to swagger_output.json');
  
  // Basic validation check
  const parsed = JSON.parse(spec);
  if (!parsed.components || !parsed.components.schemas) {
    console.error('Validation Failed: components.schemas is missing!');
    process.exit(1);
  }
  
  const schemas = Object.keys(parsed.components.schemas);
  console.log('Found Schemas:', schemas.join(', '));
  
  if (parsed.paths['/auth/register'].post.responses['201']) {
    console.log('Verification Success: /auth/register has response 201 defined.');
  } else {
    console.error('Verification Failed: /auth/register is missing response 201!');
    process.exit(1);
  }

} catch (error) {
  console.error('Error during Swagger generation/validation:', error);
  process.exit(1);
}
