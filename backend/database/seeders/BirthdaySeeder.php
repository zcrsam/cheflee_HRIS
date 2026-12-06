<?php

namespace Database\Seeders;

use App\Models\Birthday;
use Illuminate\Database\Seeder;

class BirthdaySeeder extends Seeder
{
    public function run(): void
    {
        $rows = json_decode(file_get_contents(__DIR__.'/birthdays.json'), true);

        foreach ($rows as $row) {
            Birthday::firstOrCreate(['name' => $row['name'], 'month' => $row['month'], 'day' => $row['day']], $row);
        }
    }
}
