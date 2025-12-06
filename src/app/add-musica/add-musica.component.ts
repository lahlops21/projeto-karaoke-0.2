// src/app/components/add-musica/add-musica.component.ts

import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators, FormGroup } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { MusicaAdminService } from '../service/musica-admin.service';
import { TokenService } from '../service/token.service';

@Component({
  standalone: true,
  selector: 'app-add-musica',
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './add-musica.component.html',
  styleUrls: ['./add-musica.component.css']
})
export class AddMusicaComponent implements OnInit {

  private fb = inject(FormBuilder);
  private musicaService = inject(MusicaAdminService);
  private tokenService = inject(TokenService);
  private router = inject(Router);

  // Estados
  loading = signal(false);
  sucesso = signal(false);
  erro = signal<string | null>(null);
  avisoLetra = signal(false);
  
  // Formulário com campos obrigatórios: titulo, codigo_musica, artistas ids, interprete_musica
  
  form!: FormGroup;
  artistas: any[] = [];

  ngOnInit() {
  this.form = this.fb.group({
    titulo: ['', Validators.required],
    codigo_musica: ['', Validators.required],
    letra_musica: [''],
    interprete_musica: [''],
    artistaIds: this.fb.control<number[]>([])
  });

  // Verifica token e carrega artistas
    const token = this.tokenService.get();
    if (!token) {
      this.router.navigate(['/admin/login']);
      return;
    }
  this.carregarArtistas();
}

carregarArtistas() {
  this.musicaService.listarArtistas().subscribe(res => {
    this.artistas = res;
  });
}

  // Volta para o painel
  voltarParaPainel(): void {
    this.router.navigate(['/admin/painel']);
  }

  // Cancela e volta pro painel
  cancelar(): void {
    this.router.navigate(['/admin/painel']);
  }

  // Limpa o formulário
  limparFormulario(): void {
    this.form.reset();
    // garante que artistaIds volte para array vazio
    this.form.get('artistaIds')?.setValue([]);
    this.avisoLetra.set(false);
  }

  // Submit do formulário
  async onSubmit(): Promise<void> {
    if (this.form.invalid) return;
    // Verifica se tem letra
    
    const letraMusica = this.form.value.letra_musica?.trim();   
    
    // Mostra aviso se não tiver letra (dica de UX)
    if (!letraMusica) {
      this.avisoLetra.set(true);
      // Mantém o aviso visível por 4 segundos
      setTimeout(() => this.avisoLetra.set(false), 4000);
    }

    this.loading.set(true);
    this.erro.set(null);
    this.sucesso.set(false);

    try {
      const payload = {
        titulo: this.form.value.titulo!,
        codigo_musica: this.form.value.codigo_musica!,
        letra_musica: letraMusica || null,
        interprete_musica: this.form.value.interprete_musica || null,
        artistaIds: (this.form.value.artistaIds || []).map(id => Number(id))
      };

      await this.musicaService.adicionarMusica(payload);

      this.sucesso.set(true);
      this.limparFormulario();

      setTimeout(() => this.sucesso.set(false), 5000);
    } catch (err: any) {
      console.error('Erro ao adicionar música:', err);
      if (err.status === 401) {
        this.tokenService.set(null);
        this.router.navigate(['/admin/login']);
        return;
      }
      this.erro.set(err.error?.message || err.message || 'Erro ao adicionar música.');
      setTimeout(() => this.erro.set(null), 6000);
    } finally {
      this.loading.set(false);
    }
  }
}