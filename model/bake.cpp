#include <cmath>
#include <algorithm>
#include <cstdio>
#include <vector>
#include <cstdint>
using namespace std;
struct alignas(16) Ray{ float x,y,z,nearT,dx,dy,dz,time,farT;unsigned mask,id,flags;};
using H=void*;
extern "C" {
H rtcNewDevice(const char*); H rtcNewScene(H); H rtcNewGeometry(H,int); H rtcSetNewGeometryBuffer(H,int,unsigned,int,size_t,size_t);void rtcCommitGeometry(H);unsigned rtcAttachGeometry(H,H);void rtcCommitScene(H); void rtcOccluded1(H,Ray*,H);
}
struct Vec{
 float x,y,z;
 Vec operator+(Vec b) const{return {x+b.x,y+b.y,z+b.z};}
 Vec operator*(float b)const{return{x*b,y*b,z*b};}
 Vec operator-(Vec b)const{return *this+b*(-1);}
 float dot(Vec b){return x*b.x+y*b.y+z*b.z;}
 Vec cross(Vec b){return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
 Vec unit(){return *this*(1/sqrtf(dot(*this)+1e-15));}
};
struct Vertex{Vec p,n,c;float mat,id;};
struct Packed{short p[3];unsigned char color[3],id;};
H scene;
bool block(Vec p, Vec d,float len){
 Ray ray{p.x,p.y,p.z,.001f,d.x,d.y,d.z,0,len,~0u,0,0};
 rtcOccluded1(scene,&ray,nullptr);return ray.farT<0;
}
struct Light{Vec p,c; float power;};
int main(int argc,char**argv){
 unsigned N,M,L;int s=argc>1?atoi(argv[1]):32;
 fread(&N,4,1,stdin);fread(&M,4,1,stdin);fread(&L,4,1,stdin);fprintf(stderr,"%u vertices %u tris %u lights\n",N,M,L);
 vector<Vertex> verts(N);vector<Light>lights(L);fread(verts.data(),sizeof(Vertex),N,stdin);fread(lights.data(),sizeof(Light),L,stdin);
 auto device=rtcNewDevice(nullptr);scene=rtcNewScene(device);auto mesh=rtcNewGeometry(device,0);
 auto v=(Vec*)rtcSetNewGeometryBuffer(mesh,1,0,0x9003,12,N);
 auto ix=(unsigned*)rtcSetNewGeometryBuffer(mesh,0,0,0x5003,12,M);
 for(int i=0;i<N;i++)v[i]=verts[i].p;
 fread(ix,12,M,stdin);rtcCommitGeometry(mesh);rtcAttachGeometry(scene,mesh);rtcCommitScene(scene);
 vector<Packed> out(N);
 #pragma omp parallel for schedule(dynamic,128)
 for(int j=0;j<N;j++){
 auto [pos,n,c,mat,id]=verts[j]; Vec p=pos+n*.003f;
 Vec X=n.cross(fabs(n.y)>.9f?Vec{1,0,0}:Vec{0,1,0}).unit(),Y=n.cross(X);
 float ao=0,sky=0,sun=0;
 Vec sunDir=Vec{.42,1,.55}.unit();
 unsigned seed=j*19446271u+234397u;
 auto randf=[&](){seed^=seed<<13;seed^=seed>>17;seed^=seed<<5;return float(seed)*2.3283064e-10f;};
 float phi=randf()*6.2832f;
 for(int i=0;i<s;i++){
 float u=(i+.5f)/s;float a=phi+2.39996f*i;float x=cosf(a)*sqrtf(u),y=sinf(a)*sqrtf(u);
 Vec d=X*x+Y*y+n*sqrtf(1-u);
 float r=randf();
 if(!block(p,d,.025f+1.45f*r*r))ao++;
 if(!block(p,d,5))sky+=max(.0f,d.y);
 if(i<s/2){
 Vec sd=(sunDir+Vec{x*.39f,0,y*.39f}).unit();if(n.dot(sd)>0&&!block(p,sd,8))sun+=n.dot(sd)*2;
 }
 }
 ao/=s;sky/=s;sun/=s;
 Vec lighting=Vec{.083f,.076f,.082f}+Vec{.341f,.335f,.362f}*(ao*ao)+Vec{.263f,.372f,.638f}*sky+Vec{.494f,.367f,.239f}*sun;
 for(auto &l:lights){
 Vec delta=l.p-p;float sq=delta.dot(delta);if(sq>4.5f)continue;
 float val=l.power*max(.0f,n.dot(delta.unit()))/(.09f+sq);
 if(val<.006f)continue;
 float k=0;int cnt=min(18,s/2);for(int i=0;i<cnt;i++){
 Vec q=delta+Vec{randf()-.5f,randf()-.5f,randf()-.5f}*.19;
 k+=!block(p,q,.99f);
 }
 lighting=lighting+l.c*(val*k/cnt);
 }
 auto color=[&](float c,float l){float f=c*sqrtf(l);if(mat==1)f=c;if(f>227)f=227+28*(1-expf((227-f)/28));return (unsigned char)clamp(f,0.f,255.f);};
 out[j]={{short(roundf(pos.x*5000)),short(roundf(pos.y*5000)),short(roundf(pos.z*5000))},{color(c.x,lighting.x),color(c.y,lighting.y),color(c.z,lighting.z)},(unsigned char)id};
 }
 fwrite(&N,4,1,stdout);fwrite(&M,4,1,stdout);fwrite(out.data(),10,N,stdout);fwrite(ix,12,M,stdout);
}
