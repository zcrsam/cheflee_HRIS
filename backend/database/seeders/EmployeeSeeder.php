<?php

namespace Database\Seeders;

use App\Models\Employee;
use Illuminate\Database\Seeder;

class EmployeeSeeder extends Seeder
{
    public function run(): void
    {
        $rows = json_decode(file_get_contents(__DIR__.'/employees.json'), true);

        foreach ($rows as $row) {
            Employee::firstOrCreate(['title' => $row['title']], $row);
        }
    }
}
