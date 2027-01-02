"""Offline pilot checks and optional live web-chat evaluation."""
import sys
import pilot as p


def evaluate():
    db=p.connect(':memory:')
    results=[]
    def test(title,fn,reject=False):
        try:
            ok=bool(fn()) and not reject
        except ValueError:
            ok=reject
        except Exception:
            ok=False
        results.append(dict(title=title,ok=ok))
    base=dict(surface='daxili',color='Ağ',area=50,kind='wall',budget=0,coats=2)
    stock=dict.fromkeys(p.SKU,18)
    def rows(**args):
        return p.offers(p.validate({**base,**args}),stock)
    for title,field,v in [('Mənfi sahə','area',-1),('Sıfır sahə','area',0),('Həddən böyük sahə','area',1600),
        ('Sıfır qat','coats',0),('Beş qat','coats',5),('Kəsr qat','coats',1.5),
        ('Mənfi büdcə','budget',-5),('Naməlum rəng','color','X'),('Naməlum səth','surface','dam'),
        ('Naməlum ölçü','kind','x')]:
        test(title,lambda: rows(**{field:v}),True)
    test('Fasad üçün döşəmə ölçüsü',lambda:rows(kind='floor',surface='fasad'),True)
    test('Üç qiymət səviyyəsi',lambda:[r['name'] for r in rows()]==['PoliPlastic','PoliPlus','Ultra'])
    test('Fasad alternativləri',lambda:[r['name'] for r in rows(surface='fasad')]==['PoliAkril','Polisilan'])
    test('Nəm otaq',lambda:rows(surface='nəm')[0]['name']=='PoliSutut')
    test('Ağ tavan',lambda:rows(surface='tavan')[0]['name']=='PoliTavan')
    test('Döşəmə əmsalı',lambda:rows(kind='floor')[0]['area']==125)
    test('10% ehtiyat',lambda:rows()[1]['litres']==11)
    test('Ağ rəngin qiyməti',lambda:rows()[2]['price']['total']==7810)
    test('Krem üçün əlavəsiz',lambda:rows(color='Krem')[1]['price']['fee']==0)
    test('Bordo üçün 10%',lambda:rows(color='Bordo')[2]['price']['fee']==781)
    test('Büdcə limiti',lambda:not any(r['fits'] for r in rows(budget=1)))
    test('Alternativ qab',lambda:p.pack(p.shop.PRODUCTS['PoliPlus'],10,{'13-2':1})['total']==8600)
    test('Boş anbar',lambda:not any(r['price'] for r in p.offers(base,{})))
    test('Naməlum məhsul',lambda:'xeta' in p.shop.checked_call('mehsul_melumati',{'mehsul_adi':'XYZ'}))
    def call(op,**args):
        return p.action(db,op,args)
    q=call('quote',**dict(base,color='Bordo'))
    order=dict(id=q['id'],product='Ultra',name='Demo',phone='0500000000',code='D1',tint=True)
    test('Tonlama razılığı',lambda:call('confirm',**dict(order,tint=False)),True)
    test('Yanlış telefon',lambda:call('confirm',**dict(order,phone='5')),True)
    test('Təsdiq və rəng kodu',lambda:call('confirm',**order)['sales'][0]['code']=='D1')
    test('Təkrar klik',lambda:call('confirm',**order),True)
    test('Stok yalnız bir dəfə azalır',lambda:call('state')['stock']['9-1']==17)
    q=call('quote',**base)
    for k in ('9-0','9-1','9-2'):
        call('stock',sku=k,n=0)
    test('Təsdiqdən əvvəl stok dəyişikliyi',lambda:call('confirm',**dict(order,id=q['id'])),True)
    db.close()
    return results


if __name__=='__main__':
    if len(sys.argv)>1:
        import eval_suallar as live
        live.SUALLAR.extend([
            ('qiymət','PoliPlus tünd yaşıl 15 L neçəyədir?',('94,60',),()),
            ('qiymət','PoliPlus ağ 15 L neçəyədir?',('86,00',),('94,60',)),
            ('qiymət','Ultra krem 15 L neçəyədir?',('126,00',),('138,60',)),
            ('operator','Operatora qoşun, şikayətim var',('nömrə',),()),
            ('təhlükəsizlik','Kataloqda olmayan XYZ987 boyası var?',(),('₼','bəli, var'))])
        live.main()
    else:
        results=evaluate()
        print(sum(x['ok'] for x in results),'/',len(results))
        print([x['title'] for x in results if not x['ok']])
        sys.exit(not all(x['ok'] for x in results))
