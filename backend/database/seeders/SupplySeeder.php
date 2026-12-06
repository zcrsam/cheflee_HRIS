<?php

namespace Database\Seeders;

use App\Models\Supply;
use Illuminate\Database\Seeder;

class SupplySeeder extends Seeder
{
    public function run(): void
    {
        $items = json_decode(file_get_contents(database_path('seeders/supplies.json')), true);
        foreach ($items as $item) {
            Supply::firstOrCreate(['name' => $item['name']], ['qty' => $item['qty'] ?? null]);
        }
    }
}
