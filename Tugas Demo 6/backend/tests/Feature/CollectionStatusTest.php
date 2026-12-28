<?php

namespace Tests\Feature;

use App\Models\Media;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CollectionStatusTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    private Media $media;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();
        $this->media = Media::create(['title' => 'Monster', 'type' => 'anime']);
    }

    private function url(string $suffix = ''): string
    {
        return "/api/users/{$this->user->id}/collection{$suffix}";
    }

    public function test_media_baru_otomatis_planned_dan_tampil_di_koleksi(): void
    {
        $this->actingAs($this->user, 'api');

        $this->postJson($this->url(), ['media_id' => $this->media->id])
            ->assertCreated()->assertJsonPath('data.status', 'PLANNED');

        $this->getJson($this->url())
            ->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.status', 'PLANNED');
    }

    public function test_pemilik_bisa_mengubah_status(): void
    {
        $this->actingAs($this->user, 'api');
        $this->user->media()->attach($this->media);

        // dua kali: status yang sama tetap dianggap berhasil
        foreach ([1, 2] as $_) {
            $this->patchJson($this->url("/{$this->media->id}"), ['status' => 'COMPLETED'])
                ->assertOk()->assertJsonPath('data.status', 'COMPLETED');
        }
    }

    public function test_ubah_status_ditolak_jika_tidak_valid(): void
    {
        $url = $this->url("/{$this->media->id}");
        $this->patchJson($url, ['status' => 'COMPLETED'])->assertUnauthorized();

        $this->actingAs($this->user, 'api');
        $this->patchJson($url, ['status' => 'COMPLETED'])->assertNotFound();
        $this->patchJson($url, ['status' => 'NGAWUR'])->assertUnprocessable();

        $this->user->media()->attach($this->media);
        $this->actingAs(User::factory()->create(), 'api');
        $this->patchJson($url, ['status' => 'COMPLETED'])->assertForbidden();
        $this->assertDatabaseHas('media_user', ['media_id' => $this->media->id, 'status' => 'PLANNED']);
    }

    public function test_hapus_dari_koleksi_hanya_oleh_pemilik(): void
    {
        $url = $this->url("/{$this->media->id}");
        $this->user->media()->attach($this->media);

        $this->actingAs(User::factory()->create(), 'api');
        $this->deleteJson($url)->assertForbidden();

        $this->actingAs($this->user, 'api');
        $this->deleteJson($url)->assertOk();
        $this->deleteJson($url)->assertNotFound();
        $this->assertDatabaseCount('media_user', 0);
        $this->assertModelExists($this->media);   // media tetap ada di katalog
    }

    public function test_filter_status(): void
    {
        $this->actingAs($this->user, 'api');
        $other = Media::create(['title' => 'Berserk', 'type' => 'manga']);
        $this->user->media()->attach($this->media);
        $this->user->media()->attach($other, ['status' => 'COMPLETED']);

        $this->getJson($this->url('?status=COMPLETED'))
            ->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $other->id);
        $this->getJson($this->url('?status=IN_PROGRESS'))->assertJsonCount(0, 'data');
        $this->getJson($this->url())->assertJsonCount(2, 'data');
        $this->getJson($this->url('?status=NGAWUR'))->assertUnprocessable();
    }
}
